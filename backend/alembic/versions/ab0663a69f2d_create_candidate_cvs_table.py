"""create_candidate_cvs_table

Revision ID: ab0663a69f2d
Revises: b138e1c9e284
Create Date: 2026-06-06 10:38:32.174321

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'ab0663a69f2d'
down_revision: Union[str, None] = 'b138e1c9e284'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


from pgvector.sqlalchemy import Vector


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector;")
    op.create_table('candidate_cvs',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('candidate_id', sa.Integer(), nullable=False),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('summary', sa.Text(), nullable=True),
    sa.Column('file_path', sa.String(length=512), nullable=False),
    sa.Column('embedding', Vector(768), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['candidate_id'], ['users.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_candidate_cvs_candidate_id'), 'candidate_cvs', ['candidate_id'], unique=False)
    op.create_index(op.f('ix_candidate_cvs_id'), 'candidate_cvs', ['id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_candidate_cvs_id'), table_name='candidate_cvs')
    op.drop_index(op.f('ix_candidate_cvs_candidate_id'), table_name='candidate_cvs')
    op.drop_table('candidate_cvs')

