import pytest
from unittest.mock import MagicMock, patch
from sqlalchemy import text
from src.db.session import check_connection

def test_check_connection_success():
    """
    Test that check_connection returns True when the connection is successful.
    """
    with patch("src.db.session.engine") as mock_engine:
        # Set up mocks for connection and execution
        mock_connection = MagicMock()
        mock_engine.connect.return_value.__enter__.return_value = mock_connection
        
        result = check_connection()
        
        assert result is True
        mock_engine.connect.assert_called_once()
        mock_connection.execute.assert_called_once()

def test_check_connection_failure():
    """
    Test that check_connection returns False when the connection fails.
    """
    with patch("src.db.session.engine") as mock_engine:
        # Force the connection to raise an exception
        mock_engine.connect.side_effect = Exception("Connection refused")
        
        result = check_connection()
        
        assert result is False
        mock_engine.connect.assert_called_once()

