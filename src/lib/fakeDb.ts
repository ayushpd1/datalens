import { DatabaseSync } from "node:sqlite";

type Primitive = string | number | boolean | null;
type Row = Record<string, Primitive>;

export interface MockColumn {
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: "YES" | "NO";
  is_primary_key: boolean;
  is_foreign_key: boolean;
  foreign_table_name: string | null;
  foreign_column_name: string | null;
  column_default: string | null;
}

export interface MockConnection {
  id: string;
  userId: string;
  name: string;
  provider: string;
  tableUri: string;
  description?: string;
}

interface MockTable {
  name: string;
  columns: MockColumn[];
  rows: Row[];
}

interface MockDataset {
  id: string;
  name: string;
  uri: string;
  description: string;
  tables: MockTable[];
}

interface MockState {
  connections: MockConnection[];
  docs: Record<string, { tableName: string; content: string }[]>;
  embeddedConnections: Set<string>;
}

const DEFAULT_CONNECTION_ID = "demo-neon-db";
const DEFAULT_USER_ID = "demo-user";
const RETAIL_DEMO_ID = "demo-retail-ops-db";
const NOW = Date.now();

function isoAt(daysAgo: number, minuteOffset = 0) {
  return new Date(NOW - daysAgo * 24 * 60 * 60 * 1000 + minuteOffset * 60 * 1000).toISOString();
}

function dateAt(daysAgo: number) {
  return new Date(NOW - daysAgo * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function currencySeed(index: number, base: number, swing: number) {
  return Number((base + (index % 37) * swing + index * 13.17).toFixed(2));
}

function buildColumns(tableName: string, defs: Array<Omit<MockColumn, "table_name">>): MockColumn[] {
  return defs.map((column) => ({ table_name: tableName, ...column }));
}

function buildStartupDataset(): MockDataset {
  const rowCount = 1000;
  const companies: Row[] = Array.from({ length: rowCount }, (_, index) => {
    const id = index + 1;
    return {
      id,
      name: `Company ${id}`,
      industry: ["AI", "Fintech", "SaaS", "Cloud", "Healthtech"][index % 5],
      founded_date: dateAt(900 - (index % 365)),
      website: `https://company-${id}.example.com`,
      total_funding: currencySeed(index, 500000, 18000),
      status: ["active", "trialing", "churn-risk"][index % 3],
      created_at: isoAt(500 - (index % 240), index),
    };
  });

  const users: Row[] = Array.from({ length: rowCount }, (_, index) => {
    const id = index + 1;
    const companyId = (index % rowCount) + 1;
    return {
      id,
      company_id: companyId,
      email: `user${id}@company-${companyId}.example.com`,
      first_name: `First${id}`,
      last_name: `Last${id}`,
      role: ["admin", "member", "analyst", "ops"][index % 4],
      last_login: isoAt(index % 40, index),
      is_active: index % 9 !== 0,
      created_at: isoAt(400 - (index % 200), index),
    };
  });

  const subscriptions: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    company_id: (index % rowCount) + 1,
    plan_name: ["Starter", "Growth", "Pro", "Enterprise"][index % 4],
    status: ["active", "past_due", "active", "active", "paused"][index % 5],
    billing_cycle: index % 2 === 0 ? "monthly" : "annual",
    monthly_rate: currencySeed(index, 49, 7),
    start_date: isoAt(300 - (index % 180), index),
    end_date: index % 7 === 0 ? isoAt(-(index % 90), index) : null,
    created_at: isoAt(320 - (index % 180), index),
  }));

  const invoices: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    subscription_id: (index % rowCount) + 1,
    amount: currencySeed(index, 99, 5),
    status: ["paid", "paid", "pending", "overdue"][index % 4],
    due_date: isoAt(-(index % 60), index),
    paid_date: index % 4 === 3 ? null : isoAt(index % 45, index),
    created_at: isoAt(200 - (index % 120), index),
  }));

  const investors: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    name: `Investor ${index + 1}`,
    investment_firm: ["Sequoia", "Accel", "Lightspeed", "YC", "Peak"][index % 5],
    contact_email: `investor${index + 1}@funds.example.com`,
    created_at: isoAt(700 - (index % 300), index),
  }));

  const fundingRounds: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    company_id: (index % rowCount) + 1,
    round_type: ["Seed", "Series A", "Series B", "Bridge"][index % 4],
    amount: currencySeed(index, 250000, 45000),
    valuation: currencySeed(index, 2500000, 175000),
    round_date: dateAt(650 - (index % 280)),
  }));

  const roundInvestors: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    funding_round_id: (index % rowCount) + 1,
    investor_id: ((index * 7) % rowCount) + 1,
    contribution: currencySeed(index, 50000, 12000),
  }));

  const productFeatures: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    name: `Feature ${index + 1}`,
    description: `Capability ${index + 1} for analytics, automation, and reporting.`,
    is_active: index % 11 !== 0,
  }));

  const featureUsage: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    company_id: (index % rowCount) + 1,
    feature_id: ((index * 3) % rowCount) + 1,
    usage_count: 50 + index * 2,
    last_used: isoAt(index % 20, index),
  }));

  return {
    id: DEFAULT_CONNECTION_ID,
    name: "Startup Demo DB",
    uri: "mock://startup-demo",
    description: "Large startup analytics dataset",
    tables: [
      {
        name: "companies",
        columns: buildColumns("companies", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "name", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "industry", data_type: "varchar", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "founded_date", data_type: "date", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "website", data_type: "varchar", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "total_funding", data_type: "numeric", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "0.00" },
          { column_name: "status", data_type: "varchar", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "'active'" },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: companies,
      },
      {
        name: "users",
        columns: buildColumns("users", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "company_id", data_type: "integer", is_nullable: "YES", is_primary_key: false, is_foreign_key: true, foreign_table_name: "companies", foreign_column_name: "id", column_default: null },
          { column_name: "email", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "first_name", data_type: "varchar", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "last_name", data_type: "varchar", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "role", data_type: "varchar", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "'member'" },
          { column_name: "last_login", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "is_active", data_type: "boolean", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "true" },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: users,
      },
      {
        name: "subscriptions",
        columns: buildColumns("subscriptions", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "company_id", data_type: "integer", is_nullable: "YES", is_primary_key: false, is_foreign_key: true, foreign_table_name: "companies", foreign_column_name: "id", column_default: null },
          { column_name: "plan_name", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "status", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "billing_cycle", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "monthly_rate", data_type: "numeric", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "start_date", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "end_date", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: subscriptions,
      },
      {
        name: "invoices",
        columns: buildColumns("invoices", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "subscription_id", data_type: "integer", is_nullable: "YES", is_primary_key: false, is_foreign_key: true, foreign_table_name: "subscriptions", foreign_column_name: "id", column_default: null },
          { column_name: "amount", data_type: "numeric", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "status", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "due_date", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "paid_date", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: invoices,
      },
      {
        name: "investors",
        columns: buildColumns("investors", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "name", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "investment_firm", data_type: "varchar", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "contact_email", data_type: "varchar", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: investors,
      },
      {
        name: "funding_rounds",
        columns: buildColumns("funding_rounds", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "company_id", data_type: "integer", is_nullable: "YES", is_primary_key: false, is_foreign_key: true, foreign_table_name: "companies", foreign_column_name: "id", column_default: null },
          { column_name: "round_type", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "amount", data_type: "numeric", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "valuation", data_type: "numeric", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "round_date", data_type: "date", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
        ]),
        rows: fundingRounds,
      },
      {
        name: "round_investors",
        columns: buildColumns("round_investors", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "funding_round_id", data_type: "integer", is_nullable: "YES", is_primary_key: false, is_foreign_key: true, foreign_table_name: "funding_rounds", foreign_column_name: "id", column_default: null },
          { column_name: "investor_id", data_type: "integer", is_nullable: "YES", is_primary_key: false, is_foreign_key: true, foreign_table_name: "investors", foreign_column_name: "id", column_default: null },
          { column_name: "contribution", data_type: "numeric", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
        ]),
        rows: roundInvestors,
      },
      {
        name: "product_features",
        columns: buildColumns("product_features", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "name", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "description", data_type: "text", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "is_active", data_type: "boolean", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "true" },
        ]),
        rows: productFeatures,
      },
      {
        name: "feature_usage",
        columns: buildColumns("feature_usage", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "company_id", data_type: "integer", is_nullable: "YES", is_primary_key: false, is_foreign_key: true, foreign_table_name: "companies", foreign_column_name: "id", column_default: null },
          { column_name: "feature_id", data_type: "integer", is_nullable: "YES", is_primary_key: false, is_foreign_key: true, foreign_table_name: "product_features", foreign_column_name: "id", column_default: null },
          { column_name: "usage_count", data_type: "integer", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "0" },
          { column_name: "last_used", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
        ]),
        rows: featureUsage,
      },
    ],
  };
}

function buildRetailOpsDataset(): MockDataset {
  const rowCount = 100;

  const warehouses: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    name: `Warehouse ${index + 1}`,
    city: ["Mumbai", "Delhi", "Bengaluru", "Pune", "Hyderabad"][index % 5],
    region: ["West", "North", "South"][index % 3],
    capacity_units: 8000 + index * 35,
    manager_name: `Manager ${index + 1}`,
    is_active: index % 12 !== 0,
    created_at: isoAt(250 - index, index),
  }));

  const suppliers: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    supplier_name: `Supplier ${index + 1}`,
    category: ["Electronics", "Home", "Apparel", "Grocery"][index % 4],
    country: ["India", "UAE", "Singapore", "Germany"][index % 4],
    rating: 3 + (index % 3),
    contact_email: `supplier${index + 1}@vendors.example.com`,
    created_at: isoAt(320 - index, index),
  }));

  const products: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    supplier_id: (index % rowCount) + 1,
    sku: `SKU-${String(index + 1).padStart(4, "0")}`,
    product_name: `Product ${index + 1}`,
    category: ["Electronics", "Home", "Apparel", "Grocery"][index % 4],
    unit_cost: currencySeed(index, 12, 4),
    unit_price: currencySeed(index, 22, 6),
    is_discontinued: index % 19 === 0,
    created_at: isoAt(200 - index, index),
  }));

  const customers: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    customer_code: `CUST-${String(index + 1).padStart(4, "0")}`,
    full_name: `Customer ${index + 1}`,
    email: `customer${index + 1}@buyers.example.com`,
    city: ["Mumbai", "Delhi", "Bengaluru", "Chennai", "Kolkata"][index % 5],
    tier: ["Bronze", "Silver", "Gold", "Platinum"][index % 4],
    is_active: index % 14 !== 0,
    created_at: isoAt(180 - index, index),
  }));

  const orders: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    customer_id: (index % rowCount) + 1,
    warehouse_id: ((index * 3) % rowCount) + 1,
    order_number: `ORD-${String(index + 1).padStart(5, "0")}`,
    order_status: ["placed", "packed", "shipped", "delivered"][index % 4],
    order_total: currencySeed(index, 120, 16),
    ordered_at: isoAt(60 - (index % 30), index),
    created_at: isoAt(60 - (index % 30), index),
  }));

  const orderItems: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    order_id: (index % rowCount) + 1,
    product_id: ((index * 5) % rowCount) + 1,
    quantity: 1 + (index % 6),
    unit_price: currencySeed(index, 24, 5),
    line_total: currencySeed(index, 24, 5) * (1 + (index % 6)),
    created_at: isoAt(58 - (index % 28), index),
  }));

  const shipments: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    order_id: (index % rowCount) + 1,
    warehouse_id: ((index * 3) % rowCount) + 1,
    tracking_number: `TRK-${String(index + 1).padStart(6, "0")}`,
    carrier: ["BlueDart", "Delhivery", "DHL", "XpressBees"][index % 4],
    shipment_status: ["created", "in_transit", "delivered", "delayed"][index % 4],
    shipped_at: isoAt(45 - (index % 25), index),
    delivered_at: index % 4 === 2 ? isoAt(40 - (index % 25), index) : null,
  }));

  const inventoryMovements: Row[] = Array.from({ length: rowCount }, (_, index) => ({
    id: index + 1,
    product_id: ((index * 5) % rowCount) + 1,
    warehouse_id: ((index * 3) % rowCount) + 1,
    shipment_id: (index % rowCount) + 1,
    movement_type: ["inbound", "outbound", "adjustment"][index % 3],
    quantity_delta: index % 3 === 1 ? -(1 + (index % 5)) : 5 + (index % 8),
    reference_note: `Movement note ${index + 1}`,
    moved_at: isoAt(35 - (index % 18), index),
  }));

  return {
    id: RETAIL_DEMO_ID,
    name: "Retail Ops Demo DB",
    uri: "mock://retail-ops-demo",
    description: "Relational retail operations dataset with 100 rows per table",
    tables: [
      {
        name: "warehouses",
        columns: buildColumns("warehouses", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "name", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "city", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "region", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "capacity_units", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "manager_name", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "is_active", data_type: "boolean", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "true" },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: warehouses,
      },
      {
        name: "suppliers",
        columns: buildColumns("suppliers", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "supplier_name", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "category", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "country", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "rating", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "contact_email", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: suppliers,
      },
      {
        name: "products",
        columns: buildColumns("products", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "supplier_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "suppliers", foreign_column_name: "id", column_default: null },
          { column_name: "sku", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "product_name", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "category", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "unit_cost", data_type: "numeric", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "unit_price", data_type: "numeric", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "is_discontinued", data_type: "boolean", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "false" },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: products,
      },
      {
        name: "customers",
        columns: buildColumns("customers", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "customer_code", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "full_name", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "email", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "city", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "tier", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "is_active", data_type: "boolean", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "true" },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: customers,
      },
      {
        name: "orders",
        columns: buildColumns("orders", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "customer_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "customers", foreign_column_name: "id", column_default: null },
          { column_name: "warehouse_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "warehouses", foreign_column_name: "id", column_default: null },
          { column_name: "order_number", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "order_status", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "order_total", data_type: "numeric", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "ordered_at", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: orders,
      },
      {
        name: "order_items",
        columns: buildColumns("order_items", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "order_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "orders", foreign_column_name: "id", column_default: null },
          { column_name: "product_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "products", foreign_column_name: "id", column_default: null },
          { column_name: "quantity", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "unit_price", data_type: "numeric", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "line_total", data_type: "numeric", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "created_at", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: "CURRENT_TIMESTAMP" },
        ]),
        rows: orderItems,
      },
      {
        name: "shipments",
        columns: buildColumns("shipments", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "order_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "orders", foreign_column_name: "id", column_default: null },
          { column_name: "warehouse_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "warehouses", foreign_column_name: "id", column_default: null },
          { column_name: "tracking_number", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "carrier", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "shipment_status", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "shipped_at", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "delivered_at", data_type: "timestamp", is_nullable: "YES", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
        ]),
        rows: shipments,
      },
      {
        name: "inventory_movements",
        columns: buildColumns("inventory_movements", [
          { column_name: "id", data_type: "integer", is_nullable: "NO", is_primary_key: true, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "product_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "products", foreign_column_name: "id", column_default: null },
          { column_name: "warehouse_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "warehouses", foreign_column_name: "id", column_default: null },
          { column_name: "shipment_id", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: true, foreign_table_name: "shipments", foreign_column_name: "id", column_default: null },
          { column_name: "movement_type", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "quantity_delta", data_type: "integer", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "reference_note", data_type: "varchar", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
          { column_name: "moved_at", data_type: "timestamp", is_nullable: "NO", is_primary_key: false, is_foreign_key: false, foreign_table_name: null, foreign_column_name: null, column_default: null },
        ]),
        rows: inventoryMovements,
      },
    ],
  };
}

const datasets = [buildStartupDataset(), buildRetailOpsDataset()];
const datasetByUri = new Map(datasets.map((dataset) => [dataset.uri, dataset]));
const datasetById = new Map(datasets.map((dataset) => [dataset.id, dataset]));

function getDatasetByRef(ref?: string | null) {
  if (!ref) return datasets[0];
  return datasetByUri.get(ref) ?? datasetById.get(ref) ?? datasets[0];
}

function getDatasetByConnectionId(connectionId: string) {
  const found = state.connections.find((connection) => connection.id === connectionId);
  return getDatasetByRef(found?.tableUri ?? connectionId);
}

function buildDocs(connectionId: string, dataset: MockDataset) {
  return dataset.tables.map((table) => {
    const foreignKeys = table.columns.filter((column) => column.is_foreign_key);
    const numericColumns = table.columns.filter((column) => ["integer", "numeric"].includes(column.data_type));
    const content = [
      `# \`${table.name}\``,
      "",
      "## Business Context",
      `The \`${table.name}\` table belongs to the local \`${dataset.name}\` dataset for connection \`${connectionId}\`. It contains ${table.rows.length.toLocaleString()} generated rows.`,
      "",
      "## Schema At A Glance",
      `- Primary key columns: ${table.columns.filter((column) => column.is_primary_key).map((column) => `\`${column.column_name}\``).join(", ") || "none"}`,
      `- Foreign keys: ${foreignKeys.length > 0 ? foreignKeys.map((column) => `\`${column.column_name}\` -> \`${column.foreign_table_name}.${column.foreign_column_name}\``).join(", ") : "none"}`,
      `- Numeric analysis candidates: ${numericColumns.length > 0 ? numericColumns.map((column) => `\`${column.column_name}\``).join(", ") : "none"}`,
      "",
      "## Field Reference",
      "| Column | Type | Nullable | Notes |",
      "| --- | --- | --- | --- |",
      ...table.columns.map((column) => `| \`${column.column_name}\` | \`${column.data_type}\` | ${column.is_nullable === "YES" ? "Yes" : "No"} | ${column.is_primary_key ? "Primary key" : column.is_foreign_key ? `References \`${column.foreign_table_name}.${column.foreign_column_name}\`` : "Generated demo attribute"} |`),
      "",
      "## Common Query",
      "```sql",
      `SELECT *`,
      `FROM ${table.name}`,
      "LIMIT 25;",
      "```",
    ].join("\n");
    return { tableName: table.name, content };
  });
}

const globalState = globalThis as typeof globalThis & { __mockDataLensState?: MockState };

const state: MockState = globalState.__mockDataLensState ?? {
  connections: [
    {
      id: DEFAULT_CONNECTION_ID,
      userId: DEFAULT_USER_ID,
      name: "Startup Demo DB",
      provider: "postgresql",
      tableUri: "mock://startup-demo",
      description: "Local fake database for development",
    },
    {
      id: DEFAULT_CONNECTION_ID,
      userId: "guest",
      name: "Startup Demo DB",
      provider: "postgresql",
      tableUri: "mock://startup-demo",
      description: "Local fake database for development",
    },
    {
      id: RETAIL_DEMO_ID,
      userId: DEFAULT_USER_ID,
      name: "Retail Ops Demo DB",
      provider: "postgresql",
      tableUri: "mock://retail-ops-demo",
      description: "100-row-per-table retail operations schema",
    },
    {
      id: RETAIL_DEMO_ID,
      userId: "guest",
      name: "Retail Ops Demo DB",
      provider: "postgresql",
      tableUri: "mock://retail-ops-demo",
      description: "100-row-per-table retail operations schema",
    },
  ],
  docs: {
    [DEFAULT_CONNECTION_ID]: buildDocs(DEFAULT_CONNECTION_ID, getDatasetByRef(DEFAULT_CONNECTION_ID)),
    [RETAIL_DEMO_ID]: buildDocs(RETAIL_DEMO_ID, getDatasetByRef(RETAIL_DEMO_ID)),
  },
  embeddedConnections: new Set<string>([DEFAULT_CONNECTION_ID, RETAIL_DEMO_ID]),
};

if (!globalState.__mockDataLensState) {
  globalState.__mockDataLensState = state;
}

export function getAllTables(ref?: string) {
  return getDatasetByRef(ref).tables;
}

export function getDefaultConnectionId() {
  return DEFAULT_CONNECTION_ID;
}

export function getRetailDemoConnectionId() {
  return RETAIL_DEMO_ID;
}

export function getPresetConnectionUri(preset: "startup" | "retail-ops") {
  return preset === "retail-ops" ? "mock://retail-ops-demo" : "mock://startup-demo";
}

export function getTable(tableName: string, ref?: string) {
  return getDatasetByRef(ref).tables.find((table) => table.name === tableName);
}

export function getColumns(tableName: string, ref?: string) {
  return getTable(tableName, ref)?.columns ?? [];
}

export function getRows(tableName: string, page = 1, pageSize = 50, ref?: string) {
  const table = getTable(tableName, ref);
  if (!table) return [];
  const offset = Math.max(0, (page - 1) * pageSize);
  return table.rows.slice(offset, offset + pageSize);
}

export function getMetadata(ref?: string) {
  const dataset = getDatasetByRef(ref);
  return {
    schema: dataset.tables.flatMap((table) => table.columns),
    counts: dataset.tables.map((table) => ({ table_name: table.name, row_count: table.rows.length })),
  };
}

export function getRelations(ref?: string) {
  const dataset = getDatasetByRef(ref);
  return dataset.tables.flatMap((table) =>
    table.columns
      .filter((column) => column.is_foreign_key)
      .map((column) => ({
        source_table: table.name,
        source_column: column.column_name,
        target_table: column.foreign_table_name,
        target_column: column.foreign_column_name,
        fk_column: column.column_name,
      })),
  );
}

export function getConnections(userId: string) {
  const own = state.connections.filter((connection) => connection.userId === userId);
  if (own.length > 0) return own;
  return state.connections.filter((connection) => connection.userId === "guest");
}

export function saveConnection(values: { userId: string; name: string; provider: string; uri: string }) {
  const existing = state.connections.find(
    (connection) => connection.userId === values.userId && connection.tableUri === values.uri,
  );
  if (existing) return { success: true, id: existing.id, alreadyExists: true };

  const dataset = getDatasetByRef(values.uri);
  const id = dataset.uri === values.uri ? dataset.id : `mock-${crypto.randomUUID()}`;
  state.connections.push({
    id,
    userId: values.userId,
    name: dataset.uri === values.uri ? dataset.name : values.name,
    provider: values.provider,
    tableUri: values.uri,
    description: dataset.description,
  });
  state.docs[id] = buildDocs(id, dataset);
  state.embeddedConnections.add(id);
  return { success: true, id, alreadyExists: false };
}

export function deleteConnection(connectionId: string, userId: string) {
  const index = state.connections.findIndex(
    (connection) => connection.id === connectionId && connection.userId === userId,
  );
  if (index === -1) return { success: false, error: "Unauthorized." };
  state.connections.splice(index, 1);
  if (!datasetById.has(connectionId)) {
    delete state.docs[connectionId];
    state.embeddedConnections.delete(connectionId);
  }
  return { success: true };
}

export function getConnectionString(connectionId: string, userId: string) {
  const found = state.connections.find(
    (connection) => connection.id === connectionId && connection.userId === userId,
  );
  if (found) return found.tableUri;
  return state.connections.find((connection) => connection.id === DEFAULT_CONNECTION_ID)?.tableUri ?? "mock://startup-demo";
}

export function getDocumentation(connectionId: string) {
  return state.docs[connectionId] ?? buildDocs(connectionId, getDatasetByConnectionId(connectionId));
}

export function markEmbedded(connectionId: string) {
  state.embeddedConnections.add(connectionId);
}

export function getEmbeddingStatus(connectionId: string) {
  const docs = getDocumentation(connectionId);
  const embedded = state.embeddedConnections.has(connectionId);
  return {
    embedded: embedded && docs.length > 0,
    total: docs.length,
    embeddedCount: embedded ? docs.length : 0,
  };
}

export function getNumericAverage(rows: Row[], columnName: string) {
  const numericValues = rows
    .map((row) => row[columnName])
    .filter((value): value is number => typeof value === "number");
  if (numericValues.length === 0) return null;
  return numericValues.reduce((sum, value) => sum + value, 0) / numericValues.length;
}

export function getUniqueness(rows: Row[], columnName: string) {
  return new Set(rows.map((row) => row[columnName])).size;
}

function quoteIdentifier(identifier: string) {
  return `"${identifier.replace(/"/g, "\"\"")}"`;
}

function getSqliteType(dataType: string) {
  const normalized = dataType.toLowerCase();
  if (normalized.includes("int")) return "INTEGER";
  if (normalized.includes("numeric") || normalized.includes("decimal") || normalized.includes("real") || normalized.includes("float")) return "REAL";
  if (normalized.includes("bool")) return "INTEGER";
  return "TEXT";
}

function buildSqliteDatabase(ref?: string) {
  const dataset = getDatasetByRef(ref);
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");

  for (const table of dataset.tables) {
    const columnDefinitions = table.columns.map((column) => {
      const parts = [
        `${quoteIdentifier(column.column_name)} ${getSqliteType(column.data_type)}`,
      ];
      if (column.is_primary_key) parts.push("PRIMARY KEY");
      if (column.is_nullable === "NO") parts.push("NOT NULL");
      return parts.join(" ");
    });

    const foreignKeys = table.columns
      .filter((column) => column.is_foreign_key && column.foreign_table_name && column.foreign_column_name)
      .map(
        (column) =>
          `FOREIGN KEY (${quoteIdentifier(column.column_name)}) REFERENCES ${quoteIdentifier(column.foreign_table_name!)} (${quoteIdentifier(column.foreign_column_name!)})`,
      );

    db.exec(
      `CREATE TABLE ${quoteIdentifier(table.name)} (${[...columnDefinitions, ...foreignKeys].join(", ")})`,
    );

    if (table.rows.length === 0) continue;

    const columnNames = table.columns.map((column) => column.column_name);
    const insertStatement = db.prepare(
      `INSERT INTO ${quoteIdentifier(table.name)} (${columnNames.map(quoteIdentifier).join(", ")}) VALUES (${columnNames.map(() => "?").join(", ")})`,
    );

    for (const row of table.rows) {
      insertStatement.run(
        ...columnNames.map((columnName) => {
          const value = row[columnName];
          if (typeof value === "boolean") return value ? 1 : 0;
          return value;
        }),
      );
    }
  }

  return db;
}

function normalizeReadOnlyQuery(sqlText: string) {
  const sanitized = sqlText
    .split("\n")
    .map((line) => line.replace(/--.*$/, ""))
    .join("\n")
    .trim()
    .replace(/;+\s*$/, "");

  if (!sanitized) {
    throw new Error("Query is empty.");
  }

  if (sanitized.includes(";")) {
    throw new Error("Only a single read-only statement is supported.");
  }

  const firstKeyword = sanitized.match(/^\s*([a-z]+)/i)?.[1]?.toUpperCase();
  if (!firstKeyword || !["SELECT", "WITH", "SHOW", "DESCRIBE", "EXPLAIN"].includes(firstKeyword)) {
    throw new Error("Only read-only queries are supported.");
  }

  return sanitized;
}

function translateReadOnlyQuery(sqlText: string, ref?: string): string {
  const query = normalizeReadOnlyQuery(sqlText);

  const showTablesMatch = query.match(/^\s*SHOW\s+TABLES\s*$/i);
  if (showTablesMatch) {
    return `SELECT name AS table_name FROM sqlite_master WHERE type = 'table' ORDER BY name`;
  }

  const showColumnsMatch = query.match(/^\s*SHOW\s+(?:COLUMNS|FIELDS)\s+FROM\s+("?[\w_]+"?)\s*$/i);
  if (showColumnsMatch) {
    const tableName = showColumnsMatch[1].replace(/"/g, "");
    if (!getTable(tableName, ref)) throw new Error(`Unknown table: ${tableName}`);
    return query;
  }

  const describeMatch = query.match(/^\s*DESCRIBE\s+("?[\w_]+"?)\s*$/i);
  if (describeMatch) {
    const tableName = describeMatch[1].replace(/"/g, "");
    if (!getTable(tableName, ref)) throw new Error(`Unknown table: ${tableName}`);
    return query;
  }

  const explainMatch = query.match(/^\s*EXPLAIN\s+([\s\S]+)$/i);
  if (explainMatch) {
    const innerQuery = translateReadOnlyQuery(explainMatch[1], ref);
    return `EXPLAIN QUERY PLAN ${innerQuery}`;
  }

  return query;
}

export function executeMockQuery(sqlText: string, ref?: string) {
  const db = buildSqliteDatabase(ref);
  try {
    const translatedQuery = translateReadOnlyQuery(sqlText, ref);
    const showColumnsMatch = translatedQuery.match(/^\s*SHOW\s+(?:COLUMNS|FIELDS)\s+FROM\s+("?[\w_]+"?)\s*$/i);
    if (showColumnsMatch) {
      const tableName = showColumnsMatch[1].replace(/"/g, "");
      return db
        .prepare(`PRAGMA table_info(${quoteIdentifier(tableName)})`)
        .all()
        .map((column) => {
          const info = column as Record<string, unknown>;
          return {
            column_name: info.name as Primitive,
            data_type: info.type as Primitive,
            not_null: Boolean(info.notnull),
            default_value: info.dflt_value as Primitive,
            primary_key: Boolean(info.pk),
          };
        }) as Row[];
    }

    const describeMatch = translatedQuery.match(/^\s*DESCRIBE\s+("?[\w_]+"?)\s*$/i);
    if (describeMatch) {
      const tableName = describeMatch[1].replace(/"/g, "");
      return db
        .prepare(`PRAGMA table_info(${quoteIdentifier(tableName)})`)
        .all()
        .map((column) => {
          const info = column as Record<string, unknown>;
          return {
            column_name: info.name as Primitive,
            data_type: info.type as Primitive,
            not_null: Boolean(info.notnull),
            default_value: info.dflt_value as Primitive,
            primary_key: Boolean(info.pk),
          };
        }) as Row[];
    }

    return db.prepare(translatedQuery).all() as Row[];
  } finally {
    db.close();
  }
}
