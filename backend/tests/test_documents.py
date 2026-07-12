from app.documents import get_registry


def test_registry_loads_all_standalone_documents():
    registry = get_registry()
    # 12 catalog entries minus the Mutual NDA Cover Page sub-part.
    assert len(registry.docs) == 11
    assert "mutual-nda-coverpage" not in registry.docs
    assert "mutual-nda" in registry.docs
    for doc in registry.docs.values():
        assert doc.fields, f"{doc.slug} has no fields"
        assert doc.blocks, f"{doc.slug} has no blocks"


def test_catalog_exposes_slug_name_description():
    registry = get_registry()
    assert len(registry.catalog) == 11
    entry = next(e for e in registry.catalog if e["slug"] == "csa")
    assert entry["name"].startswith("Cloud Service Agreement")
    assert entry["description"]


def test_repeated_party_tokens_dedupe_to_one_field():
    registry = get_registry()
    csa = registry.docs["csa"]
    provider_fields = [f for f in csa.fields if f.label == "Provider"]
    customer_fields = [f for f in csa.fields if f.label == "Customer"]
    assert len(provider_fields) == 1
    assert len(customer_fields) == 1


def test_possessive_tokens_share_base_field():
    registry = get_registry()
    csa = registry.docs["csa"]
    keys = {f.key for f in csa.fields}
    assert "coverpage.provider" in keys
    assert "coverpage.provider_s" not in keys


def test_small_and_large_documents_have_expected_field_scale():
    registry = get_registry()
    assert len(registry.docs["ai-addendum"].fields) <= 8
    assert len(registry.docs["baa"].fields) <= 8
    assert len(registry.docs["csa"].fields) >= 15


def test_nda_has_explicit_party_fields():
    registry = get_registry()
    nda = registry.docs["mutual-nda"]
    keys = {f.key for f in nda.fields}
    assert "party.party_1" in keys
    assert "party.party_2" in keys
    assert len(nda.signatories) == 2


def test_evaluate_reports_missing_then_complete():
    registry = get_registry()
    missing, complete = registry.evaluate("ai-addendum", {})
    assert missing
    assert complete is False

    filled = {f.key: "value" for f in registry.docs["ai-addendum"].fields}
    missing, complete = registry.evaluate("ai-addendum", filled)
    assert missing == []
    assert complete is True


def test_evaluate_without_document_type():
    registry = get_registry()
    missing, complete = registry.evaluate(None, {})
    assert missing == []
    assert complete is False


def test_clean_form_data_drops_unknown_keys():
    registry = get_registry()
    cleaned = registry.clean_form_data(
        "ai-addendum",
        {"coverpage.customer": "Acme", "unknown.key": "x"},
    )
    assert cleaned == {"coverpage.customer": "Acme"}


def test_render_substitutes_values_and_flags_empty():
    registry = get_registry()
    rendered = registry.render(
        "ai-addendum", {"coverpage.customer": "Acme Corp"}
    )
    assert rendered["title"] == "AI Addendum"
    all_runs = [run for section in rendered["sections"] for run in section["runs"]]
    filled = [r for r in all_runs if r["text"] == "Acme Corp" and not r["empty"]]
    empty = [r for r in all_runs if r["empty"]]
    assert filled, "expected Acme Corp substituted into the body"
    assert empty, "expected unfilled placeholders flagged empty"


def test_render_reconstructs_possessive():
    registry = get_registry()
    rendered = registry.render("csa", {"coverpage.provider": "Globex"})
    all_runs = [run for section in rendered["sections"] for run in section["runs"]]
    assert any(r["text"] == "Globex's" for r in all_runs)


def test_render_includes_disclaimer():
    registry = get_registry()
    rendered = registry.render("ai-addendum", {})
    assert rendered["disclaimer"]
    assert "draft" in rendered["disclaimer"].lower()


def test_render_unknown_document_raises():
    registry = get_registry()
    try:
        registry.render("does-not-exist", {})
    except KeyError:
        return
    raise AssertionError("expected KeyError for unknown document type")
