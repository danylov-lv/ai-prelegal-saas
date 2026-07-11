from __future__ import annotations

import re
from datetime import datetime

from ..schemas import ChatRequest, ChatResponse, NdaFormData, PartyInfo

US_STATES = {
    "alabama", "alaska", "arizona", "arkansas", "california", "colorado",
    "connecticut", "delaware", "florida", "georgia", "hawaii", "idaho",
    "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine",
    "maryland", "massachusetts", "michigan", "minnesota", "mississippi",
    "missouri", "montana", "nebraska", "nevada", "new hampshire",
    "new jersey", "new mexico", "new york", "north carolina", "north dakota",
    "ohio", "oklahoma", "oregon", "pennsylvania", "rhode island",
    "south carolina", "south dakota", "tennessee", "texas", "utah", "vermont",
    "virginia", "washington", "west virginia", "wisconsin", "wyoming",
}

REQUIRED_FIELDS = [
    "effectiveDate",
    "purpose",
    "parties.0.companyName",
    "parties.0.signatoryName",
    "parties.0.title",
    "parties.0.noticeAddress",
    "parties.1.companyName",
    "parties.1.signatoryName",
    "parties.1.title",
    "parties.1.noticeAddress",
    "governingLaw",
    "jurisdiction",
]

QUESTION_BY_FIELD = {
    "effectiveDate": "What is the effective date for the NDA?",
    "purpose": "What business purpose should the NDA cover?",
    "parties.0.companyName": "What is Party 1's company name?",
    "parties.0.signatoryName": "Who will sign for Party 1?",
    "parties.0.title": "What is Party 1 signatory's title?",
    "parties.0.noticeAddress": "What notice address should Party 1 use?",
    "parties.1.companyName": "What is Party 2's company name?",
    "parties.1.signatoryName": "Who will sign for Party 2?",
    "parties.1.title": "What is Party 2 signatory's title?",
    "parties.1.noticeAddress": "What notice address should Party 2 use?",
    "governingLaw": "Which US state law should govern the NDA?",
    "jurisdiction": "Which courts should have jurisdiction?",
}


def build_fallback_response(request: ChatRequest) -> ChatResponse:
    form_data = _updated_form_data(request.form_data, request.messages[-1].content)
    missing_fields = get_missing_fields(form_data)
    noted = "I updated the NDA details I could identify."
    if not missing_fields:
        reply = f"{noted} The NDA information looks complete."
    else:
        reply = f"{noted} {QUESTION_BY_FIELD[missing_fields[0]]}"
    return ChatResponse(
        reply=reply,
        form_data=form_data,
        is_complete=not missing_fields,
        missing_fields=missing_fields,
    )


def get_missing_fields(form_data: NdaFormData) -> list[str]:
    missing: list[str] = []
    values = form_data.model_dump()
    for field in REQUIRED_FIELDS:
        value = _get_path(values, field)
        if not isinstance(value, str) or not value.strip():
            missing.append(field)
    return missing


def _updated_form_data(form_data: NdaFormData, message: str) -> NdaFormData:
    data = form_data.model_copy(deep=True)
    lower = message.lower()

    purpose = _extract_after_label(message, ["purpose", "business purpose"])
    if purpose:
        data.purpose = purpose

    effective_date = _extract_date(message)
    if effective_date:
        data.effectiveDate = effective_date

    governing_law = _extract_governing_law(message)
    if governing_law:
        data.governingLaw = governing_law

    jurisdiction = _extract_after_label(message, ["jurisdiction", "courts"])
    if jurisdiction:
        data.jurisdiction = jurisdiction

    modifications = _extract_after_label(message, ["modifications", "changes"])
    if modifications:
        data.modifications = modifications

    if "until terminated" in lower:
        data.mndaTermType = "untilTerminated"
    elif match := re.search(r"(?:mnda\s+term|agreement\s+term|expires?)\D+(\d{1,2})\s+years?", lower):
        data.mndaTermType = "expires"
        data.mndaTermYears = _clamp_years(match.group(1))

    if "in perpetuity" in lower or "perpetual" in lower:
        data.confidentialityTermType = "perpetuity"
    elif match := re.search(r"(?:confidentiality\s+term|confidential\s+for)\D+(\d{1,2})\s+years?", lower):
        data.confidentialityTermType = "years"
        data.confidentialityTermYears = _clamp_years(match.group(1))

    parties = [data.parties[0].model_copy(), data.parties[1].model_copy()]
    _update_party(parties, 0, message, ["party 1", "first party", "my company"])
    _update_party(parties, 1, message, ["party 2", "second party", "other party", "counterparty"])
    data.parties = (parties[0], parties[1])

    return data


def _update_party(parties: list[PartyInfo], idx: int, message: str, labels: list[str]) -> None:
    company = _extract_party_value(
        message,
        labels,
        ["company", "company name"],
        allow_shorthand=True,
    )
    if company:
        parties[idx].companyName = company

    signatory = _extract_party_value(message, labels, ["signatory", "signer", "print name"])
    if signatory:
        parties[idx].signatoryName = signatory

    title = _extract_party_value(message, labels, ["title"])
    if title:
        parties[idx].title = title

    notice = _extract_party_value(message, labels, ["notice address", "address", "email"])
    if notice:
        parties[idx].noticeAddress = notice


def _extract_party_value(
    message: str,
    party_labels: list[str],
    value_labels: list[str],
    allow_shorthand: bool = False,
) -> str:
    label_pattern = "|".join(re.escape(label) for label in party_labels)
    value_pattern = "|".join(re.escape(label) for label in value_labels)
    next_party = r"(?:party\s*[12]|first party|second party|other party|counterparty|my company)"
    boundary = rf"(?=,?\s+(?:and\s+)?{next_party}\b|[.;\n]|$)"
    patterns = [
        rf"(?:{label_pattern})\s+(?:{value_pattern})\s*(?:is|:)?\s*(.+?){boundary}",
    ]
    if allow_shorthand:
        patterns.append(rf"(?:{label_pattern})\s*(?:is|:)\s*(.+?){boundary}")
    for pattern in patterns:
        match = re.search(pattern, message, flags=re.IGNORECASE)
        if match:
            return _clean_value(match.group(1))
    return ""


def _extract_after_label(message: str, labels: list[str]) -> str:
    label_pattern = "|".join(re.escape(label) for label in labels)
    match = re.search(
        rf"(?:{label_pattern})\s*(?:is|:)?\s*(.+?)(?=[.;\n]|$)",
        message,
        flags=re.IGNORECASE,
    )
    return _clean_value(match.group(1)) if match else ""


def _extract_date(message: str) -> str:
    if match := re.search(r"\b(\d{4}-\d{2}-\d{2})\b", message):
        return match.group(1)
    if match := re.search(r"\b(\d{1,2})/(\d{1,2})/(\d{4})\b", message):
        month, day, year = match.groups()
        return f"{year}-{int(month):02d}-{int(day):02d}"
    match = re.search(
        r"(?:effective date|date)\s*(?:is|:)?\s*([A-Za-z]+ \d{1,2}, \d{4})",
        message,
        flags=re.IGNORECASE,
    )
    if not match:
        return ""
    try:
        return datetime.strptime(match.group(1), "%B %d, %Y").date().isoformat()
    except ValueError:
        return ""


def _extract_governing_law(message: str) -> str:
    value = _extract_after_label(message, ["governing law", "state law", "law"])
    if value:
        state = _match_state(value)
        if state:
            return state
    return _match_state(message)


def _match_state(text: str) -> str:
    lowered = text.lower()
    for state in US_STATES:
        if re.search(rf"\b{re.escape(state)}\b", lowered):
            return state.title()
    return ""


def _clamp_years(value: str) -> int:
    return max(1, min(99, int(value)))


def _get_path(values: dict, path: str):
    current = values
    for part in path.split("."):
        if isinstance(current, (list, tuple)):
            current = current[int(part)]
        else:
            current = current[part]
    return current


def _clean_value(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip(" ,:-")
