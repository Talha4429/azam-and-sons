# Azam & Sons API Reference

Base URL: `/api/`

All endpoints use Django session authentication (`SessionAuthentication`) with CSRF protection enforced on every unsafe method (`POST`, `PUT`, `PATCH`).

---

## Conventions

### Money and Quantities
- All money fields (`subtotal`, `discount`, `gst_rate`, `gst_amount`, `freight`, `total`, `rate`, `amount`) and quantity fields (`quantity`, `ordered`, `delivered`, `billed`, `balance`, `ordered_quantity`, `delivered_quantity`, `remaining_quantity`) are serialized as **JSON strings** (never floats).
- Money fields have 2 decimal places (e.g. `"25850.00"`).
- Quantity fields have 3 decimal places in responses (e.g. `"8.000"`). Input quantities may be passed as decimal strings (e.g. `"8"` or `"8.000"`).
- `rate` and `amount` are `null` on `dc` (Delivery Challan) lines. `gst_rate` is `null` on `quotation` and `po` documents.

### Dates and Timestamps
- Date fields (`date`, `inquiry_date`, `customer_po_date`, `bilty_date`, `gst_invoice_date`) use ISO 8601 `YYYY-MM-DD` format (e.g. `"2026-11-03"`).
- Datetime fields (`finalized_at`, `posted_at`, `created_at`) use ISO 8601 timestamps in the configured timezone (`Asia/Karachi`, `+05:00`).

### Pagination
List endpoints (`/api/parties/`, `/api/items/`, `/api/units/`, `/api/projects/`, `/api/terms-templates/`, `/api/documents/`) use page-number pagination with `PAGE_SIZE = 25` (`?page=1`).

```json
{
  "count": 26,
  "next": "http://localhost:8000/api/documents/?page=2",
  "previous": null,
  "results": []
}
```

### Error Shapes
- **Service / Model `ValidationError` (HTTP `400`)**:
  ```json
  {
    "detail": "Delivery quantity 999.000 exceeds PO quantity 8.000 plus 5% tolerance.",
    "errors": {
      "non_field_errors": [
        "Delivery quantity 999.000 exceeds PO quantity 8.000 plus 5% tolerance."
      ]
    }
  }
  ```
- **DRF Serializer Validation Error (HTTP `400`)**: Field-keyed object, e.g. `{"username": ["This field is required."]}`.
- **Authentication / CSRF Failure (HTTP `403`)**: `{"detail": "Authentication credentials were not provided."}` or `{"detail": "CSRF Failed: ..."}`.
- **Permission Denied (HTTP `403`)**: `{"detail": "Only an admin user can perform this action."}` (or role-specific message).
- **Throttled (HTTP `429`)**: `{"detail": "Request was throttled. Expected available in ... seconds."}`.

---

## Role & Status Matrix

| Action / Endpoint | Allowed Roles | Required Document Status |
|---|---|---|
| Read masters & documents | `admin`, `manager`, `accountant`, `data_entry` | Any |
| Create / update masters (`parties`, `items`) | `admin`, `manager` | — |
| Create draft document | `admin`, `manager`, `accountant`, `data_entry` | — |
| Update draft document (`PUT` / `PATCH`) | `admin`, `manager`, `accountant`, `data_entry` | `draft` |
| `finalize` | `admin` | `draft` |
| `definalize` | `admin` | `finalized` (not posted, no finalized downstream docs) |
| `post` | `admin` | `finalized` (`bill` only, not already posted) |
| `void` | `admin`, `manager`, `accountant`; `data_entry` (own drafts only) | `draft` |
| `revise` | `admin`, `manager`, `accountant` | `finalized` (`quotation` only) |
| `create-po` | `admin`, `manager`, `accountant` | `finalized` (`quotation` only) |
| `create-dc` | `admin`, `manager`, `accountant` | `finalized` (`po` only) |
| `create-bill` | `admin`, `manager`, `accountant` | `finalized` (`dc` only, same party, unbilled qty > 0) |

---

## 1. Auth (`/api/auth/`)

### `GET /api/auth/csrf/`
Sets the `csrftoken` cookie.
- **Roles**: Any (public).
- **Response (`200`)**: `{"detail": "CSRF cookie set."}`

### `POST /api/auth/login/`
Starts a session and rotates the session key. Throttled at `5/min` per client IP.
- **Roles**: Any (public, CSRF required).
- **Request Body**:
  - `username` (`string`, required)
  - `password` (`string`, required)
- **Response (`200`)**:
  ```json
  {
    "id": 1,
    "username": "ali",
    "full_name": "Ali Raza",
    "role": "manager"
  }
  ```
- **Errors**:
  - `400`: `{"detail": "Invalid username or password"}` (unknown user, wrong password, or inactive user)
  - `403`: Missing/invalid CSRF token
  - `429`: Rate limit exceeded

### `POST /api/auth/logout/`
Ends the current session.
- **Roles**: Any authenticated user.
- **Request Body**: `{}` (empty).
- **Response (`200`)**: `{"detail": "Logged out."}`

### `GET /api/auth/me/`
Returns the currently authenticated user.
- **Roles**: Any authenticated user.
- **Response (`200`)**: `id`, `username`, `full_name`, `role`.

---

## 2. Master Data (`/api/`)

### `GET /api/company/`
Returns the single `CompanyProfile` object.
- **Roles**: Any authenticated user.
- **Response (`200`)**: `id`, `name`, `tagline`, `subtitle`, `speciality_text`, `deals_in_text`, `gst_number`, `ntn_number`, `address`, `phones`, `fax`, `emails`, `logo`.
- **Errors**: `404` if no `CompanyProfile` exists.

### `GET /api/parties/`, `POST /api/parties/`, `GET /api/parties/{id}/`, `PUT /api/parties/{id}/`, `PATCH /api/parties/{id}/`
- **Roles**: `GET` any authenticated user; `POST`/`PUT`/`PATCH` `admin` or `manager`.
- **Query Params (`GET` list)**:
  - `search`: case-insensitive substring match on `name`
  - `is_customer`: `"true"`, `"1"`, `"yes"` or `"false"`, `"0"`, `"no"` (case-insensitive; any other value returns `400`)
  - `is_supplier`: `"true"`, `"1"`, `"yes"` or `"false"`, `"0"`, `"no"` (case-insensitive; any other value returns `400`)
  - `page`: page number
- **Fields**: `id` (read-only), `name` (`string`, required), `category` (`int|null`), `is_customer` (`bool`), `is_supplier` (`bool`), `address` (`string`), `phone` (`string`), `fax` (`string`), `email` (`string`), `ntn_number` (`string`), `gst_number` (`string`), `is_active` (`bool`), `contacts` (`array` of `{id, name, designation, email, phone}`). Updating `contacts` replaces all contacts for that party.

### `GET /api/items/`, `POST /api/items/`, `GET /api/items/{id}/`, `PUT /api/items/{id}/`, `PATCH /api/items/{id}/`
- **Roles**: `GET` any authenticated user; `POST`/`PUT`/`PATCH` `admin` or `manager`.
- **Fields**: `id`, `name` (`string`, required), `category` (`int|null`), `default_unit` (`int|null`), `is_active` (`bool`).

### `GET /api/units/`, `GET /api/units/{id}/`
- **Roles**: Any authenticated user (read-only).
- **Fields**: `id`, `name`, `short_name`.

### `GET /api/projects/`, `GET /api/projects/{id}/`
- **Roles**: Any authenticated user (read-only).
- **Fields**: `id`, `name`, `is_active`.

### `GET /api/terms-templates/`, `GET /api/terms-templates/{id}/`
- **Roles**: Any authenticated user (read-only).
- **Fields**: `id`, `document_type`, `title`, `body`, `is_active`.

---

## 3. Documents (`/api/documents/`)

### `GET /api/documents/`
Paginated list ordered by `-date`, `-id`.
- **Roles**: Any authenticated user.
- **Query Params**:
  - `type` (or `document_type`): `quotation`, `po`, `dc`, `bill`
  - `status`: `draft`, `finalized`, `void`, `superseded`
  - `party`: party ID (`int`)
  - `date_from`: `YYYY-MM-DD` (`date >= date_from`)
  - `date_to`: `YYYY-MM-DD` (`date <= date_to`)
  - `search`: case-insensitive match on `number` or `party_name`
  - `page`: page number
- **Result Item Fields**: `id`, `document_type`, `number`, `revision`, `date`, `status`, `party`, `party_name`, `subtotal`, `discount`, `gst_rate`, `gst_amount`, `freight`, `total`.

### `POST /api/documents/`
Creates a draft document, assigns a sequence number, copies party snapshot and default active terms (if `terms_text` is omitted), and calculates totals.
- **Roles**: Any authenticated user.
- **Request Body**:
  - `document_type` (`string`, required: `quotation`, `po`, `dc`, `bill`)
  - `party` (`int`, required)
  - `contact` (`int|null`, optional): `PartyContact` ID belonging to `party`; defaults to the party's first contact if omitted
  - `date` (`string`, required, `YYYY-MM-DD`)
  - `project` (`int|null`, optional)
  - `terms_text` (`string`, optional)
  - `notes` (`string`, optional)
  - `discount` (`string`, optional, default `"0.00"`)
  - `gst_rate` (`string|null`, optional; forced `null` for `quotation` and `po`)
  - `freight` (`string`, optional, default `"0.00"`)
  - `inquiry_reference`, `inquiry_date` (optional, quotation)
  - `customer_po_number`, `customer_po_date` (optional, PO)
  - `bilty_number`, `bilty_date`, `bilty_through` (optional, DC)
  - `gst_invoice_number`, `gst_invoice_date` (optional, bill)
  - `lines` (`array`, optional, default `[]`): each item has `description` (`string`, required), `quantity` (`string`, required), `line_no` (`int`, optional), `item` (`int|null`, optional), `unit` (`int|null`, optional), `rate` (`string|null`, optional), `packing` (`string`, optional).
- **Response (`201`)**: Full document detail object.

### `GET /api/documents/{id}/`
Returns full document detail including `lines`, `events`, `parent`, `children`, `references`, and `progress` on PO lines.
- **Roles**: Any authenticated user.
- **`references` block**: Contains `quotations`, `pos`, and `dcs` arrays (ordered by `date`, then `number`; not included in list items). Each item has `id`, `number`, `revision`, `date`, `status`, `customer_po_number`, `customer_po_date` (`customer_po_*` are `null` except for POs). Ancestors are included regardless of status (e.g. `superseded` or `void`). For a `quotation`, all three arrays are empty; for a `po`, `quotations` is populated; for a `dc`, `quotations` and `pos` are populated; for a `bill`, all three are populated.

### `PUT /api/documents/{id}/`, `PATCH /api/documents/{id}/`
Updates a draft document.
- **Roles**: Any authenticated user.
- **Request Body**: Any subset (for `PATCH`) of `date`, `contact`, `project`, `terms_text`, `notes`, `discount`, `gst_rate`, `freight`, `inquiry_reference`, `inquiry_date`, `customer_po_number`, `customer_po_date`, `bilty_number`, `bilty_date`, `bilty_through`, `gst_invoice_number`, `gst_invoice_date`, `lines`.
- **Line `id` semantics when `lines` is provided**:
  - A line with an `id` belonging to this document is updated in place (`source_line` is preserved).
  - A line without an `id` creates a new line (allowed only on `quotation` and `po` drafts; refused with `400` on `dc` and `bill` drafts).
  - Existing lines whose `id` is omitted from the request are deleted.
  - An `id` belonging to another document is refused with `400`.
  - On `dc` drafts only `description`, `quantity`, and `packing` may change; on `bill` drafts only `description`, `quantity`, and `rate` may change.
  - Remaining lines are renumbered `line_no` `1..n` in the submitted order.
- **Response (`200`)**: Full document detail object.
- **Errors**: `400` if document is not in `draft` status, `contact` does not belong to the document's `party`, or line rules are violated.

### `POST /api/documents/{id}/finalize/`
- **Roles**: `admin` only.
- **Request Body**: `{}` (empty).
- **Response (`200`)**: Full document detail object.
- **Errors**: `400` if not `draft`, if the document has zero lines, if DC exceeds PO quantity + tolerance, or if bill exceeds DC delivered quantity; `403` if non-admin.

### `POST /api/documents/{id}/definalize/`
Returns a finalized document back to `draft`.
- **Roles**: `admin` only.
- **Request Body**: `reason` (`string`, required, non-blank).
- **Response (`200`)**: Full document detail object.
- **Errors**: `400` if `reason` is missing or blank (field error), document is not `finalized`, bill is posted, or a finalized downstream document exists; `403` if non-admin.

### `POST /api/documents/{id}/void/`
Marks a `draft` document as `void`. The number is never reused.
- **Roles**: `admin`, `manager`, `accountant`, or `data_entry` (own drafts only).
- **Request Body**: `reason` (`string`, optional, default `""`).
- **Response (`200`)**: Full document detail object.
- **Errors**: `400` if document is not `draft`; `403` if `data_entry` tries to void another user's draft.

### `POST /api/documents/{id}/revise/`
Marks a finalized `quotation` as `superseded` and creates a new `draft` revision (`revision + 1`) with the same `number`.
- **Roles**: `admin`, `manager`, `accountant`.
- **Request Body**: `{}` (empty).
- **Response (`201`)**: Full document detail object for the new draft revision.
- **Errors**: `400` if not a finalized `quotation`.

### `POST /api/documents/{id}/post/`
Marks a finalized `bill` as posted (`posted_at`, `posted_by`).
- **Roles**: `admin` only.
- **Request Body**: `{}` (empty).
- **Response (`200`)**: Full document detail object.
- **Errors**: `400` if not a finalized `bill` or already posted; `403` if non-admin.

### `POST /api/documents/{id}/create-po/`
Creates a draft `po` from a finalized `quotation`.
- **Roles**: `admin`, `manager`, `accountant`.
- **Request Body**:
  - `customer_po_number` (`string`, required)
  - `customer_po_date` (`string`, required, `YYYY-MM-DD`)
  - `date` (`string`, optional, `YYYY-MM-DD`, defaults to today)
- **Response (`201`)**: Full document detail object for the new draft PO.

### `POST /api/documents/{id}/create-dc/`
Creates a draft `dc` from a finalized `po`.
- **Roles**: `admin`, `manager`, `accountant`.
- **Request Body**:
  - `quantities` (`object`, required): map of `po_line_id` (string key) -> quantity (`string`, e.g. `{"12": "8"}`)
  - `date` (`string`, optional, `YYYY-MM-DD`, defaults to today)
  - `bilty_number`, `bilty_date`, `bilty_through` (optional)
- **Response (`201`)**: Full document detail object for the new draft DC.

### `POST /api/documents/create-bill/`
Creates a draft `bill` from one or more finalized `dc` documents of the same party.
- **Roles**: `admin`, `manager`, `accountant`.
- **Request Body**:
  - `dc_ids` (`array[int]`, required, non-empty)
  - `date` (`string`, optional, `YYYY-MM-DD`, defaults to today)
  - `gst_rate` (`string|null`, optional)
  - `discount` (`string`, optional, default `"0.00"`)
  - `freight` (`string`, optional, default `"0.00"`)
  - `gst_invoice_number`, `gst_invoice_date` (optional)
- **Response (`201`)**: Full document detail object for the new draft bill.
- **Errors**: `400` naming any missing IDs in `dc_ids`, or if any DC is not finalized, belongs to a different party, or is already fully billed.

### `GET /api/documents/{id}/deliverable/`
Returns PO lines with remaining deliverable quantities using `delivered_quantity` and `po_line_balance`. This endpoint is intentionally unpaginated.
- **Roles**: Any authenticated user.
- **Response (`200`)**: JSON array of `{po_line_id, line_no, description, unit, ordered_quantity, delivered_quantity, remaining_quantity}`.
- **Errors**: `400` if the document is not a `po`.

---

## 4. JSON Examples (Sitara Sample Values)

### Create a draft quotation (`POST /api/documents/`)
```json
{
  "document_type": "quotation",
  "party": 1,
  "date": "2026-11-03",
  "inquiry_reference": "EMAIL",
  "inquiry_date": "2026-11-02",
  "lines": [
    {
      "description": "VALVE BALL DN12 MM PN10MM SS SCREWED",
      "quantity": "8",
      "unit": 1,
      "rate": "550.00"
    },
    {
      "description": "VALVE BALL DN12 MM PN10MM SS SCREWED",
      "quantity": "39",
      "unit": 1,
      "rate": "550.00"
    }
  ]
}
```

### Update a draft (`PATCH /api/documents/1/`)
```json
{
  "notes": "Updated delivery schedule",
  "lines": [
    {
      "description": "VALVE BALL DN12 MM PN10MM SS SCREWED",
      "quantity": "8",
      "unit": 1,
      "rate": "550.00"
    },
    {
      "description": "VALVE BALL DN12 MM PN10MM SS SCREWED",
      "quantity": "39",
      "unit": 1,
      "rate": "550.00"
    }
  ]
}
```

### Finalize (`POST /api/documents/1/finalize/`)
```json
{}
```

### Void (`POST /api/documents/1/void/`)
```json
{
  "reason": "Customer cancelled inquiry"
}
```

### Definalize (`POST /api/documents/1/definalize/`)
```json
{
  "reason": "Correction to unit rate"
}
```

### Revise (`POST /api/documents/1/revise/`)
```json
{}
```

### Create a PO from a quotation (`POST /api/documents/1/create-po/`)
```json
{
  "customer_po_number": "4400118815",
  "customer_po_date": "2026-11-19",
  "date": "2026-11-19"
}
```

### Document detail response (`GET /api/documents/1/`)
```json
{
  "id": 1,
  "document_type": "quotation",
  "number": "1-26",
  "revision": 0,
  "date": "2026-11-03",
  "status": "finalized",
  "party": 1,
  "party_name": "Sitara Chemical Industries Ltd.",
  "subtotal": "25850.00",
  "discount": "0.00",
  "gst_rate": null,
  "gst_amount": "0.00",
  "freight": "0.00",
  "total": "25850.00",
  "party_address": "32 KM Sheikhpura Road, Faisalabad",
  "party_phone": "041-4689141-46",
  "party_fax": "041-4689147-8",
  "party_ntn": "0823841-3",
  "party_gst": "04-04-2815-001-19",
  "contact_name": "Walid Asghar",
  "contact_designation": "Procurement Officer",
  "contact_email": "walid.asghar@sitara.com.pk",
  "project": null,
  "terms_text": "Rates are valid for 15 days, but after expiry you can ask for an extension.\n...",
  "notes": "",
  "inquiry_reference": "EMAIL",
  "inquiry_date": "2026-11-02",
  "customer_po_number": null,
  "customer_po_date": null,
  "bilty_number": null,
  "bilty_date": null,
  "bilty_through": null,
  "gst_invoice_number": null,
  "gst_invoice_date": null,
  "finalized_at": "2026-11-03T10:00:00+05:00",
  "posted_at": null,
  "parent": null,
  "children": [
    {
      "id": 2,
      "document_type": "po",
      "number": "1-26",
      "revision": 0,
      "status": "finalized",
      "date": "2026-11-19"
    }
  ],
  "references": {
    "quotations": [],
    "pos": [],
    "dcs": []
  },
  "lines": [
    {
      "id": 1,
      "line_no": 1,
      "item": null,
      "description": "VALVE BALL DN12 MM PN10MM SS SCREWED",
      "quantity": "8.000",
      "unit": 1,
      "unit_name": "Nos",
      "rate": "550.00",
      "amount": "4400.00",
      "packing": "",
      "source_line": null,
      "progress": null
    },
    {
      "id": 2,
      "line_no": 2,
      "item": null,
      "description": "VALVE BALL DN12 MM PN10MM SS SCREWED",
      "quantity": "39.000",
      "unit": 1,
      "unit_name": "Nos",
      "rate": "550.00",
      "amount": "21450.00",
      "packing": "",
      "source_line": null,
      "progress": null
    }
  ],
  "events": [
    {
      "id": 1,
      "action": "create",
      "username": "admin",
      "note": "",
      "created_at": "2026-11-03T09:55:00+05:00"
    },
    {
      "id": 2,
      "action": "finalize",
      "username": "admin",
      "note": "",
      "created_at": "2026-11-03T10:00:00+05:00"
    }
  ]
}
```

Example `references` block on the Sitara bill (`396-26`):
```json
{
  "quotations": [
    {
      "id": 1,
      "number": "1718-26",
      "revision": 0,
      "date": "2026-11-03",
      "status": "finalized",
      "customer_po_number": null,
      "customer_po_date": null
    }
  ],
  "pos": [
    {
      "id": 2,
      "number": "409-26",
      "revision": 0,
      "date": "2026-11-19",
      "status": "finalized",
      "customer_po_number": "4400118815",
      "customer_po_date": "2026-11-19"
    }
  ],
  "dcs": [
    {
      "id": 3,
      "number": "499-26",
      "revision": 0,
      "date": "2026-11-20",
      "status": "finalized",
      "customer_po_number": null,
      "customer_po_date": null
    }
  ]
}
```
