export interface ManagerUser {
  id: number;
  username: string;
  full_name: string;
  role: string;
}

export type DocumentType = "quotation" | "po" | "dc" | "bill";

export type DocumentStatus = "draft" | "finalized" | "void" | "superseded";

export interface DocumentListItem {
  id: number;
  number: string;
  revision: number;
  document_type: DocumentType;
  party_name: string;
  date: string;
  status: DocumentStatus;
  total: string | null;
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
  serial_no?: number;
  s_no?: number;
  description: string;
  quantity: string;
  unit: string;
  rate?: string | null;
  amount?: string | null;
  packing?: string | null;
  progress?: DocumentLineProgress | null;
}

export interface DocumentEvent {
  id: number;
  event_type?: string;
  action?: string;
  description?: string;
  note?: string;
  actor?: string;
  user?: string;
  created_at: string;
}

export interface DocumentRef {
  id: number;
  number: string;
  revision: number;
  document_type: DocumentType;
  status?: DocumentStatus;
}

export interface DocumentParty {
  id?: number;
  name?: string;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  ntn?: string | null;
  strn?: string | null;
}

export interface DocumentDetail {
  id: number;
  number: string;
  revision: number;
  document_type: DocumentType;
  date: string;
  status: DocumentStatus;
  party?: DocumentParty | null;
  party_name?: string;
  party_address?: string | null;
  party_city?: string | null;
  party_phone?: string | null;
  party_email?: string | null;
  party_ntn?: string | null;
  party_strn?: string | null;
  inquiry_reference?: string | null;
  customer_po_number?: string | null;
  bilty_number?: string | null;
  bilty_date?: string | null;
  transporter?: string | null;
  gst_invoice_number?: string | null;
  subtotal?: string | null;
  discount?: string | null;
  gst?: string | null;
  freight?: string | null;
  total?: string | null;
  terms?: string | null;
  lines: DocumentLine[];
  events: DocumentEvent[];
  parent?: DocumentRef | null;
  children?: DocumentRef[];
}
