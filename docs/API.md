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

### Discount and freight limits
On quotations, POs and bills, `discount` cannot be negative or more than the goods subtotal, and `freight` cannot be negative. Totals are recalculated and checked whenever a draft is created, updated, revised or finalized. A refusal is a `400` keyed on the field:
```json
{
  "detail": "discount: Discount 5,000.00 is more than the goods subtotal 1,476.00.",
  "errors": {"discount": ["Discount 5,000.00 is more than the goods subtotal 1,476.00."]}
}
```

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
- **Field-keyed service `ValidationError` (HTTP `400`)**: `errors` maps each field to a list of messages, and `detail` joins them as `field: message, message`. See `POST /api/auth/change-password/` for an example.
- **DRF Serializer Validation Error (HTTP `400`)**: Field-keyed object, e.g. `{"username": ["This field is required."]}`.
- **Authentication / CSRF Failure (HTTP `403`)**: `{"detail": "Authentication credentials were not provided."}` or `{"detail": "CSRF Failed: ..."}`.
- **Permission Denied (HTTP `403`)**: `{"detail": "Only an admin user can perform this action."}` (or role-specific message).
- **Throttled (HTTP `429`)**: `{"detail": "Request was throttled. Expected available in ... seconds."}`.

---

## Role & Status Matrix

| Action / Endpoint | Allowed Roles | Required Document Status |
|---|---|---|
| Read masters & documents | `admin`, `manager`, `accountant`, `data_entry` | Any |
| Create / update masters (`parties`, `party-categories`, `items`, `item-categories`, `units`, `projects`) | `admin`, `manager` | — |
| Update company profile & create/update `terms-templates` | `admin` | — |
| Manage staff accounts (`/api/users/*`) | `admin` | — |
| Change own password (`/api/auth/change-password/`) | `admin`, `manager`, `accountant`, `data_entry` | — |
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
    "role": "manager",
    "must_change_password": false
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
- **Response (`200`)**: `id`, `username`, `full_name`, `role`, `must_change_password`.

### `POST /api/auth/change-password/`
Changes the authenticated user's password, clears `must_change_password`, keeps the session signed in, rotates the session key, and records a `change_password` event. Throttled at `5/min` per user.
- **Roles**: Any authenticated user.
- **Request Body**:
  - `current_password` (`string`, required)
  - `new_password` (`string`, required; must differ from `current_password` and pass Django's password validators including minimum length 10)
- **Response (`200`)**: `{"detail": "Password changed."}`
- **Errors**:
  - `400` wrong `current_password`:
    ```json
    {
      "detail": "current_password: Current password is incorrect.",
      "errors": {"current_password": ["Current password is incorrect."]}
    }
    ```
  - `400` `new_password` fails a password validator or equals `current_password`. Every message is listed under `errors.new_password`, e.g. for `1234567890`:
    ```json
    {
      "detail": "new_password: This password is too common., This password is entirely numeric.",
      "errors": {
        "new_password": ["This password is too common.", "This password is entirely numeric."]
      }
    }
    ```
  - `400` missing field: DRF serializer shape, e.g. `{"new_password": ["This field is required."]}`.
  - `429` if throttled.

### Forced Password Change (`password_change_required`)
While `must_change_password` is `true` for the signed-in user, every API endpoint except `/api/auth/csrf/`, `/api/auth/login/`, `/api/auth/logout/`, `/api/auth/me/`, and `/api/auth/change-password/` returns `403`:
```json
{
  "detail": "You must change your temporary password first.",
  "code": "password_change_required"
}
```

---

## 1b. Staff Accounts (`/api/users/`)

All `/api/users/` endpoints require `admin` (or superuser). `DELETE` is not supported; use `is_active: false` instead.

### `GET /api/users/`
Paginated list ordered by `username`. Never returns password data.
- **Query Params**: `search` (matches `username`, `first_name`, `last_name`), `role`, `is_active` (`true`/`1`/`yes` or `false`/`0`/`no`), `page`.
- **Fields**: `id`, `username`, `first_name`, `last_name`, `full_name`, `email`, `role`, `is_active`, `must_change_password`, `last_login`, `date_joined`.

### `POST /api/users/`
Creates a staff user (`is_staff=false`, `is_superuser=false`, `must_change_password=true`) with a server-generated 14-character temporary password returned once.
- **Request Body**: `username` (`string`, required, trimmed, CI-unique), `first_name` (`string`, optional), `last_name` (`string`, optional), `email` (`string`, optional), `role` (`admin`, `manager`, `accountant`, `data_entry`, required).
- **Response (`201`)**: User fields plus `temporary_password` (returned once, never stored in clear text or `UserEvent`).

### `GET /api/users/{id}/`, `PATCH /api/users/{id}/`
Reads or updates `first_name`, `last_name`, `email`, `role`, `is_active` (`username` cannot be changed).
- **Safety rules (`400`)**: An admin cannot deactivate themselves; at least one active admin must remain; only a superuser may edit or deactivate a superuser account. Deactivating a user ends all of their active sessions.

### `POST /api/users/{id}/reset-password/`
Generates a new 14-character temporary password, sets `must_change_password=true`, ends all of that user's sessions, and returns the password once.
- **Safety rules (`400`)**: Cannot reset your own password (use `/api/auth/change-password/`); only a superuser may reset a superuser's password.
- **Response (`200`)**: `{"id": 2, "username": "ali", "temporary_password": "..."}`.

### `GET /api/users/{id}/events/`
Paginated list of `UserEvent` audit records for the user, newest first (`id`, `action`, `actor`, `actor_username`, `note`, `created_at`).

---

## 2. Master Data (`/api/`)

All master endpoints disallow `DELETE`; records are deactivated with `is_active: false` (except `units`, which only support create and rename). Names on `parties`, `party-categories`, `item-categories`, `units`, `projects`, and `items` are trimmed and must be unique case-insensitively.

### `GET /api/company/`, `PUT /api/company/`, `PATCH /api/company/`
Reads or updates the single `CompanyProfile` object (`logo` is read-only).
- **Roles**: `GET` any authenticated user; `PUT`/`PATCH` `admin` only.
- **Fields**: `id` (read-only), `name`, `tagline`, `subtitle`, `speciality_text`, `deals_in_text`, `gst_number`, `ntn_number`, `address`, `phones`, `fax`, `emails`, `logo` (read-only).
- **Example (`PATCH /api/company/`)**:
  ```json
  {"tagline": "(YOUR INDUSTRIAL PARTNER)"}
  ```
- **Errors**: `404` if no `CompanyProfile` exists; `403` for non-admin writes.

### `GET /api/party-categories/`, `POST /api/party-categories/`, `GET /api/party-categories/{id}/`, `PUT /api/party-categories/{id}/`, `PATCH /api/party-categories/{id}/`
- **Roles**: `GET` any authenticated user; writes `admin` or `manager`.
- **Fields**: `id` (read-only), `name` (`string`, required, trimmed, CI-unique).
- **Example (`POST /api/party-categories/`)**:
  Request: `{"name": "Chemicals"}` -> Response (`201`): `{"id": 1, "name": "Chemicals"}`

### `GET /api/parties/`, `POST /api/parties/`, `GET /api/parties/{id}/`, `PUT /api/parties/{id}/`, `PATCH /api/parties/{id}/`
Ordered by `name`.
- **Roles**: `GET` any authenticated user; `POST`/`PUT`/`PATCH` `admin` or `manager`.
- **Query Params (`GET` list)**:
  - `search`: case-insensitive substring match on `name`
  - `is_customer`: `"true"`, `"1"`, `"yes"` or `"false"`, `"0"`, `"no"` (case-insensitive; any other value returns `400`)
  - `is_supplier`: `"true"`, `"1"`, `"yes"` or `"false"`, `"0"`, `"no"` (case-insensitive; any other value returns `400`)
  - `is_active`: `"true"`, `"1"`, `"yes"` or `"false"`, `"0"`, `"no"` (case-insensitive; any other value returns `400`)
  - `category`: party category ID (`int`)
  - `page`: page number
- **Fields**: `id` (read-only), `name` (`string`, required, trimmed, CI-unique across all parties), `category` (`int|null`), `is_customer` (`bool`), `is_supplier` (`bool`), `address` (`string`), `phone` (`string`), `fax` (`string`), `email` (`string`), `ntn_number` (`string`), `gst_number` (`string`), `is_active` (`bool`), `contacts` (`array` of `{id, name, designation, email, phone}`).
- **Nested `contacts` `id` semantics on update**: contacts with an `id` belonging to this party are updated in place; contacts without an `id` are created; omitted contacts are deleted; foreign contact `id`s are refused with `400`.
- **Deactivation**: setting `is_active: false` returns `400` if the party has any `draft` documents. Inactive parties cannot be used for new documents, though existing finalized chains (`create-po`, `create-dc`, `create-bill`, `revise`) continue to work.

### `GET /api/item-categories/`, `POST /api/item-categories/`, `GET /api/item-categories/{id}/`, `PUT /api/item-categories/{id}/`, `PATCH /api/item-categories/{id}/`
- **Roles**: `GET` any authenticated user; writes `admin` or `manager`.
- **Fields**: `id` (read-only), `name` (`string`, required, trimmed, CI-unique).
- **Example (`POST /api/item-categories/`)**:
  Request: `{"name": "Valves"}` -> Response (`201`): `{"id": 1, "name": "Valves"}`

### `GET /api/items/`, `POST /api/items/`, `GET /api/items/{id}/`, `PUT /api/items/{id}/`, `PATCH /api/items/{id}/`
Ordered by `name`. Note: item names are currently globally unique (case-insensitive) across all categories.
- **Roles**: `GET` any authenticated user; `POST`/`PUT`/`PATCH` `admin` or `manager`.
- **Query Params (`GET` list)**: `search` (substring on `name`), `category` (`int`), `is_active` (`true`/`1`/`yes` or `false`/`0`/`no`), `page`.
- **Fields**: `id`, `name` (`string`, required, trimmed, CI-unique), `category` (`int|null`), `default_unit` (`int|null`), `is_active` (`bool`), `picture` (file, write-only, optional), `picture_url` (`string|null`, read-only), `thumbnail_url` (`string|null`, read-only).
- **Pickers**: use `?is_active=true`. Without it, inactive items are listed too.
- **Picture upload**: send the request as `multipart/form-data` with a `picture` file on `POST`, `PUT` or `PATCH`; a new file replaces the old one. JSON requests work as before and leave the picture alone. If `is_active` is left out of a form, a new item is active and an existing item is unchanged.
  - Accepts JPEG, PNG and WebP up to 5 MB and 50 megapixels, judged by the file's contents, not its name or type. SVG, HEIC, GIF and damaged files are refused.
  - Stored as WebP without metadata, turned the right way up, longest side at most 1600 px, with a 320 px thumbnail.
  - URLs are relative (`/media/items/...`) and change whenever the picture is replaced.
- **Picture errors**: `400` keyed on `picture`, e.g. `{"picture": ["The picture must be 5 MB or smaller."]}`.
- **Deleting**: not supported; deactivate the item instead. An item used on any document line cannot be deleted, in Django admin either.
- **Example (`POST /api/items/`)**:
  Request: `{"name": "Ball Valve DN12", "category": 1, "default_unit": 1, "is_active": true}` -> Response (`201`): `{"id": 1, "name": "Ball Valve DN12", "category": 1, "default_unit": 1, "is_active": true, "picture_url": null, "thumbnail_url": null}`

### `POST /api/items/{id}/remove-picture/`
Removes the item's picture and thumbnail. Does nothing if there is no picture.
- **Roles**: `admin` or `manager`.
- **Request Body**: `{}` (empty).
- **Response (`200`)**: The item, with `picture_url` and `thumbnail_url` `null`.

### `GET /api/units/`, `POST /api/units/`, `GET /api/units/{id}/`, `PUT /api/units/{id}/`, `PATCH /api/units/{id}/`
Ordered by `name`. Units have no `is_active` field (create and rename only).
- **Roles**: `GET` any authenticated user; writes `admin` or `manager`.
- **Fields**: `id`, `name` (`string`, required, trimmed, CI-unique), `short_name` (`string`).
- **Example (`POST /api/units/`)**:
  Request: `{"name": "Kilogram", "short_name": "Kg"}` -> Response (`201`): `{"id": 2, "name": "Kilogram", "short_name": "Kg"}`

### `GET /api/projects/`, `POST /api/projects/`, `GET /api/projects/{id}/`, `PUT /api/projects/{id}/`, `PATCH /api/projects/{id}/`
Ordered by `name`.
- **Roles**: `GET` any authenticated user; writes `admin` or `manager`.
- **Fields**: `id`, `name` (`string`, required, trimmed, CI-unique), `is_active` (`bool`).
- **Example (`POST /api/projects/`)**:
  Request: `{"name": "Boiler Expansion", "is_active": true}` -> Response (`201`): `{"id": 1, "name": "Boiler Expansion", "is_active": true}`

### `GET /api/terms-templates/`, `POST /api/terms-templates/`, `GET /api/terms-templates/{id}/`, `PUT /api/terms-templates/{id}/`, `PATCH /api/terms-templates/{id}/`
Ordered by `document_type`, `title`. At most one template per `document_type` may have `is_active: true`: creating or updating an active template automatically deactivates any other active template of that `document_type` in the same transaction. Editing a template only affects documents created afterwards. A quotation template may contain `{validity_days}`, typed exactly like that; each quotation's `terms_text` gets its own number there. Other document types print it as typed.
- **Roles**: `GET` any authenticated user; writes `admin` only.
- **Fields**: `id`, `document_type` (`quotation`, `po`, `dc`, `bill`), `title` (`string`, required), `body` (`string`), `is_active` (`bool`).
- **Example (`POST /api/terms-templates/`)**:
  Request: `{"document_type": "quotation", "title": "Standard 2027", "body": "Rates valid for {validity_days} days.", "is_active": true}` -> Response (`201`): `{"id": 5, "document_type": "quotation", "title": "Standard 2027", "body": "Rates valid for {validity_days} days.", "is_active": true}`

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
  - `search`: case-insensitive match on `number`, `party_name` or `customer_po_number`
  - `has_unbilled_dcs`: `true`/`1`/`yes` returns only POs with a finalized DC that still has something to bill; `false`/`0`/`no` returns the other POs; any other value is a `400`. Works with `search` and the other filters.
  - `po`: PO ID (`int`). Returns only that PO's finalized DCs that still have something to bill, with the extra fields below
  - `page`: page number
- **Result Item Fields**: `id`, `document_type`, `number`, `revision`, `date`, `due_date` (`null` except for quotations), `status`, `party`, `party_name`, `customer_po_number` (`null` except for POs), `subtotal`, `discount`, `gst_rate`, `gst_amount`, `freight`, `total`.
- **What counts as billed**: finalized bills only. A DC on a draft bill is still unbilled, so it and its PO stay listed.
- **Extra fields with `po`** (e.g. `?type=dc&po=18`): `items_summary` and `unbilled_lines` cover only lines with something left to bill.
  ```json
  {
    "po": {"id": 18, "number": "413-26", "customer_po_number": "123456"},
    "items_summary": "Ball valve DN12, Gate valve 2 inch +3 more",
    "unbilled_lines": [
      {
        "dc_line_id": 41,
        "line_no": 1,
        "description": "Ball valve DN12",
        "unit": "Nos",
        "delivered_quantity": "10.000",
        "billed_quantity": "4.000",
        "unbilled_quantity": "6.000"
      }
    ]
  }
  ```
- **Errors**: `400` keyed on `po` if it is not a number or not the ID of a PO.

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
  - `due_date` (`string|null`, optional, `YYYY-MM-DD`, quotations only): may be before `date`
  - `validity_days` (`int`, optional, `1` to `365`, quotations only): defaults to `15`; fills `{validity_days}` in the terms
  - `customer_po_number`, `customer_po_date` (optional, PO)
  - `bilty_number`, `bilty_date`, `bilty_through` (optional, DC)
  - `gst_invoice_number`, `gst_invoice_date` (optional, bill)
  - `lines` (`array`, optional, default `[]`): each item has `description` (`string`, required), `quantity` (`string`, required), `line_no` (`int`, optional), `item` (`int|null`, optional), `unit` (`int|null`, optional), `rate` (`string|null`, optional), `packing` (`string`, optional). `description` is the customer's wording and is never changed by `item`. An inactive item is a `400` keyed on `lines`.
- **Response (`201`)**: Full document detail object.
- **Errors**: `400` keyed on `due_date` or `validity_days` if the value is invalid, or if it is sent for a `po`, `dc` or `bill` (a `null` `due_date` is accepted).

### `GET /api/documents/{id}/`
Returns full document detail including `lines`, `events`, `parent`, `children`, `references`, `case_documents`, and `progress` on PO lines.
- **Roles**: Any authenticated user.
- **Line `item`**: `{"id": 5, "name": "Ball Valve DN12", "thumbnail_url": "/media/items/thumbs/....webp"}`, or `null` for a free-text line. `thumbnail_url` is `null` if the item has no picture. The name and picture are the item's current ones, on finalized documents too. The item is copied from quotation to PO, DC and bill.
- **`validity_days`**: `int` on quotations, `null` on other types and on quotations locked before this field was added.
- **`references` block**: Contains `quotations`, `pos`, and `dcs` arrays (ordered by `date`, then `number`; not included in list items). Each item has `id`, `number`, `revision`, `date`, `status`, `customer_po_number`, `customer_po_date` (`customer_po_*` are `null` except for POs). Ancestors are included regardless of status (e.g. `superseded` or `void`). For a `quotation`, all three arrays are empty; for a `po`, `quotations` is populated; for a `dc`, `quotations` and `pos` are populated; for a `bill`, all three are populated.
- **`case_documents` list**: Every document in the same case, including this one (`is_current: true`). Use it for related documents; `references` lists only what this document was made from. Each item has the `references` item fields plus `document_type` and `is_current`.
  - A case is everything reachable through line links in both directions. A quotation with two POs is one case, and a bill covering DCs from two quotations joins both. Documents without linked lines, such as quotation revisions, are joined through `parent`.
  - Documents of every status are included. Order: quotation, PO, DC, bill; then `date`, number and `revision`.

### `PUT /api/documents/{id}/`, `PATCH /api/documents/{id}/`
Updates a draft document.
- **Roles**: Any authenticated user.
- **Request Body**: Any subset (for `PATCH`) of `date`, `contact`, `project`, `terms_text`, `notes`, `discount`, `gst_rate`, `freight`, `inquiry_reference`, `inquiry_date`, `due_date`, `validity_days`, `customer_po_number`, `customer_po_date`, `bilty_number`, `bilty_date`, `bilty_through`, `gst_invoice_number`, `gst_invoice_date`, `lines`.
- **Quotation terms**: `terms_text` always has the number filled in.
  - Changing `validity_days` updates it from the wording the quotation was created with, even if the template was edited since.
  - New `terms_text` replaces that wording and may contain `{validity_days}`. Without it, the text is kept as sent and `validity_days` does not change it. Sending the current text back changes nothing.
  - `null` clears `due_date`, but is a `400` for `validity_days`. The rules for other document types are the same as on create.
  - A draft from before `validity_days` existed gets `15` when it is next saved or finalized.
- **Line `id` semantics when `lines` is provided**:
  - A line with an `id` belonging to this document is updated in place (`source_line` is preserved).
  - A line without an `id` creates a new line (allowed only on `quotation` and `po` drafts; refused with `400` on `dc` and `bill` drafts).
  - Existing lines whose `id` is omitted from the request are deleted.
  - An `id` belonging to another document is refused with `400`.
  - On `quotation` and `po` drafts, leaving `item` out of an existing line keeps its item, and `null` clears it. An inactive item cannot be newly chosen, but a line that already has one can be saved.
  - On `dc` drafts only `description`, `quantity`, and `packing` may change; on `bill` drafts only `description`, `quantity`, and `rate` may change.
  - On `dc` and `bill` drafts, a line linked to a source line needs a quantity above zero. To drop an item, leave its line out instead of sending `0`.
  - Remaining lines are renumbered `line_no` `1..n` in the submitted order.
- **Response (`200`)**: Full document detail object.
- **Errors**: `400` if document is not in `draft` status, `contact` does not belong to the document's `party`, or line rules are violated. A linked quantity of zero or less is keyed on `lines`, e.g. `{"lines": ["Line 2: quantity must be more than zero."]}`.

### `POST /api/documents/{id}/finalize/`
- **Roles**: `admin` only.
- **Request Body**: `{}` (empty).
- **Response (`200`)**: Full document detail object.
- **Errors**: `400` if not `draft`, if the document has zero lines, if discount or freight is out of range, if a linked DC or bill line has a quantity of zero or less (keyed on `lines`), if DC exceeds PO quantity + tolerance, if a DC on the bill is no longer finalized, or if the bill's total for a DC line plus what other finalized bills already billed exceeds its delivered quantity; `403` if non-admin.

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
Marks a finalized `quotation` as `superseded` and creates a new `draft` revision (`revision + 1`) with the same `number`. The revision keeps `due_date`, `validity_days` and the terms.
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
  - `quantities` (`object`, required): map of `po_line_id` (string key) -> quantity (`string`, e.g. `{"12": "8"}`). `0` leaves the line out; a negative quantity is a `400` keyed on `quantities`.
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
- **Errors**: `400` keyed on `dc_ids` naming any missing IDs or a DC listed more than once; `400` if discount or freight is out of range (see [Discount and freight limits](#discount-and-freight-limits)), or if any DC is not finalized, belongs to a different party, or is already fully billed.

### `GET /api/documents/bill-suggestion/`
Suggests a discount and freight for a bill made from the given DCs. Read-only: nothing is saved, and `create-bill` accepts other values.
- **Roles**: Any authenticated user.
- **Query Params**: `dc_ids` (required): DC IDs separated by commas, e.g. `?dc_ids=19,20`. Repeated IDs count once.
- **Rules** (the same for discount and freight, worked out for each PO):
  - Normal bill: PO amount x (value of the PO's goods in this bill / the PO's goods value), never more than what remains.
  - Completing bill (`completes_po: true`): everything that remains. A bill completes a PO when every PO line is fully delivered and no delivered quantity is left unbilled after it.
  - A suggestion is never below zero, and a suggested discount never exceeds the value of the goods in the bill.
  - `billed` counts finalized bills only. `remaining` is negative if more was billed than the PO allowed.
  - When an earlier bill covers several POs, its discount and freight are divided between them in proportion to each PO's own share.
- **Response (`200`)**:
  ```json
  {
    "goods_value": "43875.00",
    "suggested_discount": "300.00",
    "suggested_freight": "0.00",
    "pos": [
      {
        "id": 18,
        "number": "413-26",
        "customer_po_number": "123456",
        "goods_value": "87750.00",
        "bill_goods_value": "43875.00",
        "completes_po": false,
        "discount": {"po": "600.00", "billed": "0.00", "remaining": "600.00", "suggested": "300.00"},
        "freight": {"po": "0.00", "billed": "0.00", "remaining": "0.00", "suggested": "0.00"}
      }
    ]
  }
  ```
- **Errors**: `400` keyed on `dc_ids` if it is missing, not a list of numbers, or names unknown IDs; `400` if any document is not a finalized DC, belongs to a different party, or is already fully billed.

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
  "due_date": "2026-11-10",
  "validity_days": 30,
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
  "due_date": "2026-11-10",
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
  "validity_days": 30,
  "terms_text": "Rates are valid for 30 days, but after expiry you can ask for an extension.\n...",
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
  "case_documents": [
    {
      "id": 1,
      "document_type": "quotation",
      "number": "1-26",
      "revision": 0,
      "date": "2026-11-03",
      "status": "finalized",
      "customer_po_number": null,
      "customer_po_date": null,
      "is_current": true
    },
    {
      "id": 2,
      "document_type": "po",
      "number": "1-26",
      "revision": 0,
      "date": "2026-11-19",
      "status": "finalized",
      "customer_po_number": "4400118815",
      "customer_po_date": "2026-11-19",
      "is_current": false
    }
  ],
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
