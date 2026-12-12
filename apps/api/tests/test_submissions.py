import pytest
from pydantic import ValidationError

from modules.developers.routes import Developer
from modules.submissions.routes import Application, Decision


def test_no_self_assigned_roles_or_publication() -> None:
    with pytest.raises(ValidationError):
        Developer.model_validate({"slug": "a", "name": "A", "bio": "B", "role": "developer"})
    with pytest.raises(ValidationError):
        Application.model_validate(
            {"slug": "a", "name": "A", "summary": "B", "description": "C", "status": "PUBLISHED"}
        )
    with pytest.raises(ValidationError):
        Decision.model_validate({"decision": "PUBLISHED"})


def test_rejection_requires_feedback() -> None:
    with pytest.raises(ValidationError):
        Decision(decision="REJECTED", reason="   ")
    assert Decision(decision="REJECTED", reason=" Fix summary ").reason == "Fix summary"


@pytest.mark.parametrize("slug", ["invalid slug", "UPPER", "-app", "two--words", "a" * 81])
def test_invalid_slug(slug: str) -> None:
    with pytest.raises(ValidationError):
        Application(slug=slug, name="A", summary="B", description="C")
