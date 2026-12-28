from sqlalchemy.orm import Session, joinedload

from src.core.security import hash_password
from src.models.user import User
from src.schemas.user import UserCreate, UserUpdate


def get_user(db: Session, user_id: int) -> User | None:
    return db.query(User).options(joinedload(User.role), joinedload(User.partner)).filter(User.id == user_id).first()

def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()

def get_users(db: Session, skip: int = 0, limit: int = 100, role_ids: list[int] | None = None) -> list[User]:
    query = db.query(User).options(joinedload(User.role), joinedload(User.partner))
    if role_ids is not None:
        query = query.filter(User.role_id.in_(role_ids))
    return query.offset(skip).limit(limit).all()

def create_user(db: Session, user: UserCreate) -> User:
    db_user = User(
        role_id=user.role_id,
        partner_id=user.partner_id,
        full_name=user.full_name,
        email=user.email,
        password_hash=hash_password(user.password),
        is_active=user.is_active,
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def update_user(db: Session, db_user: User, user: UserUpdate) -> User:
    update_data = user.model_dump(exclude_unset=True)
    if "password" in update_data:
        password = update_data.pop("password")
        if password:
            db_user.password_hash = hash_password(password)
            
    for field, value in update_data.items():
        setattr(db_user, field, value)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def delete_user(db: Session, user_id: int) -> User | None:
    db_user = db.query(User).filter(User.id == user_id).first()
    if db_user:
        db.delete(db_user)
        db.commit()
    return db_user

