import pytest


@pytest.fixture
def live_options():
    return {}


@pytest.fixture
def catalog():
    from test_agent_journey import build_catalog

    return build_catalog()
