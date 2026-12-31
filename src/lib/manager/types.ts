export interface ManagerUser {
  id: number;
  username: string;
  full_name: string;
  role: string;
  must_change_password: boolean;
}

export const STAFF_ROLES = ["admin", "manager", "accountant", "data_entry"] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export interface StaffUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  must_change_password: boolean;
  last_login: string | null;
  date_joined: string;
}

export interface StaffUserCreated extends StaffUser {
  temporary_password: string;
}

export interface StaffPasswordReset {
  id: number;
  username: string;
  temporary_password: string;
}

export interface StaffEvent {
  id: number;
  action: string;
  actor: number | null;
  actor_username: string | null;
  note: string;
  created_at: string;
}

export type DocumentType = "quotation" | "po" | "dc" | "bill";

export type DocumentStatus = "draft" | "finalized" | "void" | "superseded";

export interface DocumentListItem {
  id: number;
  number: string;
  revision: number;
  document_type: DocumentType;
  party: number;
  party_name: string;
  date: string;
  status: DocumentStatus;
  customer_po_number?: string | null;
  subtotal?: string | null;
  discount?: string | null;
  gst_rate?: string | null;
  gst_amount?: string | null;
  freight?: string | null;
  total: string | null;
  total_quantity?: string | null;
}

export interface UnbilledDcLine {
  dc_line_id: number;
  line_no: number;
  description: string;
  unit: string | null;
  delivered_quantity: string;
  billed_quantity: string;
  unbilled_quantity: string;
}

export interface UnbilledDc extends DocumentListItem {
  po: { id: number; number: string; customer_po_number: string | null };
  items_summary: string;
  unbilled_lines: UnbilledDcLine[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface DocumentLineProgress {
  ordered: string;
  delivered: string;
  billed: string;
  balance: string;
}

export interface DocumentLine {
  id: number;
  line_no: number;
  item?: LineItemRef | null;
  description: string;
  quantity: string;
  unit: number | null;
  unit_name?: string | null;
  rate?: string | null;
  amount?: string | null;
  packing?: string | null;
  source_line?: number | null;
  progress?: DocumentLineProgress | null;
}

export interface DocumentEvent {
  id: number;
  action: string;
  username?: string;
  note?: string;
  created_at: string;
}

export interface DocumentRef {
  id: number;
  number: string;
  revision: number;
  document_type: DocumentType;
  status?: DocumentStatus;
  date?: string;
}

export interface DocumentReferenceItem {
  id: number;
  number: string;
  revision: number;
  date: string;
  status: DocumentStatus;
  customer_po_number: string | null;
  customer_po_date: string | null;
}

export interface CaseDocument extends DocumentReferenceItem {
  document_type: DocumentType;
  is_current: boolean;
}

export interface DocumentReferences {
  quotations: DocumentReferenceItem[];
  pos: DocumentReferenceItem[];
  dcs: DocumentReferenceItem[];
}

export interface CompanyProfile {
  id: number;
  name: string;
  tagline: string;
  subtitle: string;
  speciality_text: string;
  deals_in_text: string;
  gst_number: string;
  ntn_number: string;
  address: string;
  phones: string;
  fax: string;
  emails: string;
  logo: string | null;
}

export interface DocumentDetail {
  id: number;
  number: string;
  revision: number;
  document_type: DocumentType;
  date: string;
  status: DocumentStatus;
  party: number;
  party_name: string;
  party_address?: string | null;
  party_phone?: string | null;
  party_fax?: string | null;
  party_ntn?: string | null;
  party_gst?: string | null;
  contact?: number | null;
  contact_name?: string | null;
  contact_designation?: string | null;
  contact_email?: string | null;
  project?: number | null;
  terms_text?: string | null;
  notes?: string | null;
  inquiry_reference?: string | null;
  inquiry_date?: string | null;
  due_date?: string | null;
  validity_days?: number | null;
  customer_po_number?: string | null;
  customer_po_date?: string | null;
  bilty_number?: string | null;
  bilty_date?: string | null;
  bilty_through?: string | null;
  gst_invoice_number?: string | null;
  gst_invoice_date?: string | null;
  finalized_at?: string | null;
  posted_at?: string | null;
  posted_by?: string | number | null;
  posted_by_username?: string | null;
  subtotal?: string | null;
  discount?: string | null;
  gst_rate?: string | null;
  gst_amount?: string | null;
  freight?: string | null;
  total?: string | null;
  lines: DocumentLine[];
  events: DocumentEvent[];
  parent?: DocumentRef | null;
  children?: DocumentRef[];
  references: DocumentReferences;
  case_documents: CaseDocument[];
}

export interface PartyContact {
  id: number;
  name: string;
  designation?: string | null;
  email?: string | null;
  phone?: string | null;
}

export interface Party {
  id: number;
  name: string;
  category?: number | null;
  is_customer: boolean;
  is_supplier: boolean;
  address?: string | null;
  phone?: string | null;
  fax?: string | null;
  email?: string | null;
  ntn_number?: string | null;
  gst_number?: string | null;
  is_active: boolean;
  contacts: PartyContact[];
}

export interface PartyCategory {
  id: number;
  name: string;
}

export interface ItemCategory {
  id: number;
  name: string;
}

export interface Item {
  id: number;
  name: string;
  category: number | null;
  default_unit: number | null;
  is_active: boolean;
  picture_url: string | null;
  thumbnail_url: string | null;
}

export interface LineItemRef {
  id: number;
  name: string;
  thumbnail_url: string | null;
}

export interface Unit {
  id: number;
  name: string;
  short_name: string;
}

export interface Project {
  id: number;
  name: string;
  is_active: boolean;
}

export interface TermsTemplate {
  id: number;
  document_type: DocumentType;
  title: string;
  body: string;
  is_active: boolean;
}

export interface DeliverableLine {
  po_line_id: number;
  line_no: number;
  description: string;
  unit: string | null;
  ordered_quantity: string;
  delivered_quantity: string;
  remaining_quantity: string;
}

export interface BillSuggestionAmounts {
  po: string;
  billed: string;
  remaining: string;
  suggested: string;
}

export interface BillSuggestionPo {
  id: number;
  number: string;
  customer_po_number: string | null;
  goods_value: string;
  bill_goods_value: string;
  completes_po: boolean;
  discount: BillSuggestionAmounts;
  freight: BillSuggestionAmounts;
}

export interface BillSuggestion {
  goods_value: string;
  suggested_discount: string;
  suggested_freight: string;
  pos: BillSuggestionPo[];
}
