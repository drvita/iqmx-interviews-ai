"""create_job_profiles_table

Revision ID: a06cdb9dcbe2
Revises: ab0663a69f2d
Create Date: 2026-06-06 10:38:44.580024

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a06cdb9dcbe2'
down_revision: Union[str, None] = 'ab0663a69f2d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


from pgvector.sqlalchemy import Vector


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector;")
    op.create_table('job_profiles',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('uuid', sa.UUID(), nullable=False, unique=True, server_default=sa.text("gen_random_uuid()")),
    sa.Column('created_by', sa.Integer(), nullable=True),
    sa.Column('partner_id', sa.Integer(), nullable=True),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('description', sa.Text(), nullable=True),
    sa.Column('short_description', sa.String(length=255), nullable=True),
    sa.Column('max_messages', sa.Integer(), nullable=True),
    sa.Column('system_prompt', sa.Text(), nullable=False),
    sa.Column('is_active', sa.Boolean(), nullable=False),
    sa.Column('embedding', Vector(768), nullable=True),
    sa.Column('start_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('end_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['created_by'], ['users.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['partner_id'], ['partners.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_job_profiles_created_by'), 'job_profiles', ['created_by'], unique=False)
    op.create_index(op.f('ix_job_profiles_id'), 'job_profiles', ['id'], unique=False)
    op.create_index(op.f('ix_job_profiles_partner_id'), 'job_profiles', ['partner_id'], unique=False)
    op.create_index(op.f('ix_job_profiles_uuid'), 'job_profiles', ['uuid'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_job_profiles_partner_id'), table_name='job_profiles')
    op.drop_index(op.f('ix_job_profiles_id'), table_name='job_profiles')
    op.drop_index(op.f('ix_job_profiles_created_by'), table_name='job_profiles')
    op.drop_table('job_profiles')

