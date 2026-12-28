from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from src.api.deps import get_current_user
from src.crud import partner as crud_partner
from src.db.session import get_db
from src.models import User
from src.schemas.partner import PartnerCreate, PartnerResponse, PartnerUpdate

router = APIRouter()

@router.post("/", response_model=PartnerResponse, status_code=status.HTTP_201_CREATED)
def create_partner_endpoint(
    partner_in: PartnerCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new partner.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    db_partner = crud_partner.get_partner_by_name(db, name=partner_in.name)
    if db_partner:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Partner with this name already registered"
        )
    return crud_partner.create_partner(db=db, partner=partner_in)

@router.get("/", response_model=list[PartnerResponse])
def read_partners_endpoint(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve partners.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    return crud_partner.get_partners(db, skip=skip, limit=limit)

@router.get("/{partner_id}", response_model=PartnerResponse)
def read_partner_endpoint(
    partner_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get partner by ID.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    db_partner = crud_partner.get_partner(db, partner_id=partner_id)
    if not db_partner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Partner not found"
        )
    return db_partner

@router.put("/{partner_id}", response_model=PartnerResponse)
def update_partner_endpoint(
    partner_id: int,
    partner_in: PartnerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update partner.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    db_partner = crud_partner.get_partner(db, partner_id=partner_id)
    if not db_partner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Partner not found"
        )
    if partner_in.name and partner_in.name != db_partner.name:
        existing_partner = crud_partner.get_partner_by_name(db, name=partner_in.name)
        if existing_partner:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Partner with this name already registered"
            )
    return crud_partner.update_partner(db=db, db_partner=db_partner, partner_in=partner_in)

@router.delete("/{partner_id}", response_model=PartnerResponse)
def delete_partner_endpoint(
    partner_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Soft delete partner (sets is_active = False).
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    db_partner = crud_partner.get_partner(db, partner_id=partner_id)
    if not db_partner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Partner not found"
        )
    return crud_partner.delete_partner_soft(db=db, partner_id=partner_id)
