import pytest
from src.models import Partner

def test_create_partner_success(auth_client, db_session):
    partner_data = {
        "name": "New Partner Test",
        "is_active": True
    }
    response = auth_client.post("/api/partners/", json=partner_data)
    assert response.status_code == 201
    
    data = response.json()
    assert data["name"] == "New Partner Test"
    assert data["is_active"] is True
    assert "id" in data

    # Verify directly from database
    db_partner = db_session.query(Partner).filter_by(name="New Partner Test").first()
    assert db_partner is not None
    assert db_partner.is_active is True

def test_create_partner_duplicate_name(auth_client, db_session):
    # Setup existing partner
    existing = Partner(name="Duplicate Partner", is_active=True)
    db_session.add(existing)
    db_session.commit()

    partner_data = {
        "name": "Duplicate Partner",
        "is_active": True
    }
    response = auth_client.post("/api/partners/", json=partner_data)
    assert response.status_code == 400
    assert response.json()["detail"] == "Partner with this name already registered"

def test_read_partners(auth_client, db_session):
    partner1 = Partner(name="Partner One", is_active=True)
    partner2 = Partner(name="Partner Two", is_active=False)
    db_session.add_all([partner1, partner2])
    db_session.commit()

    response = auth_client.get("/api/partners/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2
    names = [p["name"] for p in data]
    assert "Partner One" in names
    assert "Partner Two" in names

def test_read_partner_by_id(auth_client, db_session):
    partner = Partner(name="Single Partner", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    response = auth_client.get(f"/api/partners/{partner.id}")
    assert response.status_code == 200
    assert response.json()["name"] == "Single Partner"
    assert response.json()["id"] == partner.id

def test_read_partner_not_found(auth_client):
    response = auth_client.get("/api/partners/9999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Partner not found"

def test_update_partner_success(auth_client, db_session):
    partner = Partner(name="Old Partner Name", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    update_payload = {
        "name": "New Partner Name",
        "is_active": False
    }
    response = auth_client.put(f"/api/partners/{partner.id}", json=update_payload)
    assert response.status_code == 200
    
    data = response.json()
    assert data["name"] == "New Partner Name"
    assert data["is_active"] is False

    # Check database
    db_session.refresh(partner)
    assert partner.name == "New Partner Name"
    assert partner.is_active is False

def test_update_partner_duplicate_name(auth_client, db_session):
    partner1 = Partner(name="Unique Partner 1", is_active=True)
    partner2 = Partner(name="Unique Partner 2", is_active=True)
    db_session.add_all([partner1, partner2])
    db_session.commit()
    db_session.refresh(partner1)

    update_payload = {
        "name": "Unique Partner 2"
    }
    response = auth_client.put(f"/api/partners/{partner1.id}", json=update_payload)
    assert response.status_code == 400
    assert response.json()["detail"] == "Partner with this name already registered"

def test_delete_partner_soft(auth_client, db_session):
    partner = Partner(name="Partner to Soft Delete", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    response = auth_client.delete(f"/api/partners/{partner.id}")
    assert response.status_code == 200
    assert response.json()["is_active"] is False

    # Confirm in database that the record is STILL there but is_active is False
    db_partner = db_session.query(Partner).filter_by(id=partner.id).first()
    assert db_partner is not None
    assert db_partner.is_active is False

def test_partner_endpoints_unauthorized(client):
    response = client.get("/api/partners/")
    assert response.status_code == 401
    
    response = client.post("/api/partners/", json={"name": "No auth"})
    assert response.status_code == 401


def test_partner_endpoints_forbidden_for_candidates_and_interviewers(client, db_session):
    from src.main import app
    from src.api.deps import get_current_user
    from src.models import Role, User

    # Create candidate role and user
    role_cand = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role_cand:
        role_cand = Role(name="Candidate", description="Candidate role")
        db_session.add(role_cand)
        db_session.commit()
    cand_user = User(role_id=role_cand.id, full_name="Cand User", email="cand@example.com", is_active=True)
    db_session.add(cand_user)
    db_session.commit()

    # Create interviewer role and user
    role_int = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role_int:
        role_int = Role(name="Interviewer", description="Interviewer role")
        db_session.add(role_int)
        db_session.commit()
    int_user = User(role_id=role_int.id, full_name="Int User", email="int@example.com", is_active=True)
    db_session.add(int_user)
    db_session.commit()

    db_session.refresh(cand_user, ["role"])
    db_session.refresh(int_user, ["role"])

    for mock_user in [cand_user, int_user]:
        app.dependency_overrides[get_current_user] = lambda u=mock_user: u

        # List
        response = client.get("/api/partners/")
        assert response.status_code == 403

        # Create
        response = client.post("/api/partners/", json={"name": f"Test {mock_user.email}"})
        assert response.status_code == 403

        # Detail
        response = client.get("/api/partners/1")
        assert response.status_code == 403

        # Update
        response = client.put("/api/partners/1", json={"name": "Updated Name"})
        assert response.status_code == 403

        # Delete
        response = client.delete("/api/partners/1")
        assert response.status_code == 403

    del app.dependency_overrides[get_current_user]
