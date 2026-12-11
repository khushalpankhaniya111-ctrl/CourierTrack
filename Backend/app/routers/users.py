"""Admin-only user management: list, create (with role), change role, delete."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, UserRole
from app.schemas import AdminCreateUserRequest, MessageResponse, UpdateUserRoleRequest, UserOut
from app.security import hash_password, require_roles

router = APIRouter(prefix="/admin/users", tags=["Admin - Users"])

require_admin = require_roles(UserRole.ADMIN)


def _db_error(db: Session, exc: SQLAlchemyError) -> HTTPException:
    db.rollback()
    return HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=f"Database error: {exc.orig or exc}",
    )


def _get_user_or_404(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return user


def _admin_count(db: Session) -> int:
    return db.scalar(select(func.count(User.id)).where(User.role == UserRole.ADMIN.value)) or 0


@router.get("", response_model=list[UserOut])
def list_users(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[User]:
    try:
        return list(db.scalars(select(User).order_by(User.id.desc())).all())
    except SQLAlchemyError as exc:
        raise _db_error(db, exc) from exc


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: AdminCreateUserRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> User:
    normalized_email = payload.email.strip().lower()
    try:
        if db.scalar(select(User).where(User.email == normalized_email)) is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )
        user = User(
            full_name=payload.full_name.strip(),
            email=normalized_email,
            phone=payload.phone.strip() if payload.phone else None,
            password_hash=hash_password(payload.password),
            role=payload.role.value,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        raise _db_error(db, exc) from exc


@router.patch("/{user_id}/role", response_model=UserOut)
def update_user_role(
    user_id: int,
    payload: UpdateUserRoleRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> User:
    try:
        user = _get_user_or_404(db, user_id)
        if user.id == admin.id and payload.role != UserRole.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot remove your own admin role.",
            )

        if user.role != payload.role.value:
            user.role = payload.role.value
            # Force the user to sign in again so their JWT carries the new role
            user.active_session_id = None
            user.refresh_token_hash = None
            db.commit()
            db.refresh(user)
        return user
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        raise _db_error(db, exc) from exc


@router.delete("/{user_id}", response_model=MessageResponse)
def delete_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> MessageResponse:
    try:
        user = _get_user_or_404(db, user_id)
        if user.id == admin.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot delete your own account.",
            )
        if user.role == UserRole.ADMIN.value and _admin_count(db) <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete the last remaining admin.",
            )
        name = user.full_name
        db.delete(user)
        db.commit()
        return MessageResponse(message=f"User '{name}' deleted successfully.")
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        raise _db_error(db, exc) from exc
