from sqlalchemy.orm import Session

from src.models.partner import Partner
from src.schemas.partner import PartnerCreate, PartnerUpdate


def get_partner(db: Session, partner_id: int) -> Partner | None:
    return db.query(Partner).filter(Partner.id == partner_id).first()

def get_partner_by_name(db: Session, name: str) -> Partner | None:
    return db.query(Partner).filter(Partner.name == name).first()

def get_partners(db: Session, skip: int = 0, limit: int = 100) -> list[Partner]:
    return db.query(Partner).offset(skip).limit(limit).all()

def create_partner(db: Session, partner: PartnerCreate) -> Partner:
    db_partner = Partner(
        name=partner.name,
        is_active=partner.is_active,
    )
    db.add(db_partner)
    db.commit()
    db.refresh(db_partner)
    return db_partner

def update_partner(db: Session, db_partner: Partner, partner_in: PartnerUpdate) -> Partner:
    update_data = partner_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_partner, field, value)
    db.add(db_partner)
    db.commit()
    db.refresh(db_partner)
    return db_partner

def delete_partner_soft(db: Session, partner_id: int) -> Partner | None:
    db_partner = db.query(Partner).filter(Partner.id == partner_id).first()
    if db_partner:
        db_partner.is_active = False
        db.add(db_partner)
        db.commit()
        db.refresh(db_partner)
    return db_partner
