from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, UserRole
from app.schemas import (
    LoginRequest,
    LogoutRequest,
    MessageResponse,
    RefreshTokenRequest,
    RegisterRequest,
    TokenResponse,
    UserOut,
)
from app.security import (
    bearer_scheme,
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_session_id,
    get_current_user,
    hash_password,
    hash_token,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

DEFAULT_SIGNUP_ROLE = UserRole.RECEIVER


def _issue_session_tokens(user: User, db: Session, session_id: str | None = None) -> TokenResponse:
    sid = session_id or generate_session_id()
    access_token, access_expires_in = create_access_token(user, sid)
    refresh_token, refresh_expires_in = create_refresh_token(user, sid)

    user.active_session_id = sid
    user.refresh_token_hash = hash_token(refresh_token)
    db.commit()
    db.refresh(user)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=access_expires_in,
        refresh_expires_in=refresh_expires_in,
        session_id=sid,
        user=UserOut.model_validate(user),
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    normalized_email = payload.email.strip().lower()
    try:
        existing = db.scalar(select(User).where(User.email == normalized_email))
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        now = datetime.now(UTC)
        user = User(
            full_name=payload.full_name.strip(),
            email=normalized_email,
            phone=payload.phone.strip() if payload.phone else None,
            password_hash=hash_password(payload.password),
            # Self sign-up always gets the default role; only admins can assign other roles
            role=DEFAULT_SIGNUP_ROLE.value,
            is_active=True,
            last_login_at=now,
        )
        db.add(user)
        db.flush()

        return _issue_session_tokens(user, db)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database error: {exc.orig or exc}",
        ) from exc


@router.post("/login", response_model=TokenResponse)
def login_user(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    normalized_email = payload.email.strip().lower()
    try:
        user = db.scalar(select(User).where(User.email == normalized_email))
        if user is None or not verify_password(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This user account is deactivated.",
            )

        # Record latest login timestamp and rotate active_session_id so any previous session is invalidated
        user.last_login_at = datetime.now(UTC)
        return _issue_session_tokens(user, db)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database error: {exc.orig or exc}",
        ) from exc


@router.post("/refresh", response_model=TokenResponse)
def refresh_access_token(
    payload: RefreshTokenRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    token_data = decode_token(payload.refresh_token, expected_type="refresh")
    sub = token_data.get("sub")
    sid = token_data.get("sid")
    if not sub or not sid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed refresh token.",
        )

    try:
        user = db.get(User, int(sub))
        if user is None or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account not found or inactive.",
            )

        if user.active_session_id != sid:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session invalidated because a newer login occurred.",
            )

        if user.refresh_token_hash != hash_token(payload.refresh_token):
            # Token replay or revoked refresh token -> revoke entire session
            user.active_session_id = None
            user.refresh_token_hash = None
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token was already used or revoked. Please log in again.",
            )

        # Rotate refresh token while keeping the active tab's session_id
        return _issue_session_tokens(user, db, session_id=sid)
    except HTTPException:
        raise
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database error: {exc.orig or exc}",
        ) from exc


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.post("/logout", response_model=MessageResponse)
def logout_user(
    payload: LogoutRequest | None = None,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> MessageResponse:
    user_id: int | None = None
    session_id: str | None = None

    if credentials and credentials.scheme.lower() == "bearer":
        try:
            token_data = decode_token(credentials.credentials, expected_type="access")
            user_id = int(token_data["sub"])
            session_id = token_data.get("sid")
        except HTTPException:
            pass

    if user_id is None and payload and payload.refresh_token:
        try:
            token_data = decode_token(payload.refresh_token, expected_type="refresh")
            user_id = int(token_data["sub"])
            session_id = token_data.get("sid")
        except HTTPException:
            pass

    if user_id is not None:
        try:
            user = db.get(User, user_id)
            if user and (session_id is None or user.active_session_id == session_id):
                user.active_session_id = None
                user.refresh_token_hash = None
                db.commit()
        except SQLAlchemyError:
            db.rollback()

    return MessageResponse(message="Logged out successfully.")
