import {
  pgTable,
  serial,
  varchar,
  integer,
  timestamp,
  text,
  decimal,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// --- Roles ---
export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(), // e.g., 'admin', 'manager', 'stock_officer', 'driver'
  description: text("description"),
  permissions: jsonb("permissions").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// --- Employees ---
export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  roleId: integer("role_id").references(() => roles.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// --- Vehicles ---
export const vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  licensePlate: varchar("license_plate", { length: 50 }).notNull().unique(),
  brand: varchar("brand", { length: 100 }),
  model: varchar("model", { length: 100 }),
  status: varchar("status", { length: 50 }).default("active"), // active, maintenance, retired
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// --- Part Items ---
export const partItems = pgTable("part_items", {
  id: serial("id").primaryKey(),
  partCode: varchar("part_code", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  unit: varchar("unit", { length: 50 }).notNull(), // e.g., 'pcs', 'liters', 'sets'
  quantity: integer("quantity").notNull().default(0),
  minQuantity: integer("min_quantity").notNull().default(0), // for low stock alerts
  price: decimal("price", { precision: 10, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// --- Receives (รับอะไหล่เข้า) ---
export const receives = pgTable("receives", {
  id: serial("id").primaryKey(),
  documentNo: varchar("document_no", { length: 100 }).notNull().unique(),
  receiveDate: timestamp("receive_date").defaultNow().notNull(),
  supplierName: varchar("supplier_name", { length: 255 }),
  poNumber: varchar("po_number", { length: 100 }),
  receiverId: integer("receiver_id").references(() => employees.id).notNull(),
  remarks: text("remarks"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const receiveItems = pgTable("receive_items", {
  id: serial("id").primaryKey(),
  receiveId: integer("receive_id").references(() => receives.id).notNull(),
  partItemId: integer("part_item_id").references(() => partItems.id).notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }),
});

// --- Requisitions (เบิกอะไหล่) ---
export const requisitions = pgTable("requisitions", {
  id: serial("id").primaryKey(),
  documentNo: varchar("document_no", { length: 100 }).notNull().unique(),
  requisitionDate: timestamp("requisition_date").defaultNow().notNull(),
  vehicleId: integer("vehicle_id").references(() => vehicles.id), // อาจจะเบิกเพื่อรถคันไหน
  requesterId: integer("requester_id").references(() => employees.id).notNull(), // คนเบิก
  approverId: integer("approver_id").references(() => employees.id), // คนอนุมัติ
  status: varchar("status", { length: 50 }).default("pending"), // pending, approved, rejected
  remarks: text("remarks"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const requisitionItems = pgTable("requisition_items", {
  id: serial("id").primaryKey(),
  requisitionId: integer("requisition_id").references(() => requisitions.id).notNull(),
  partItemId: integer("part_item_id").references(() => partItems.id).notNull(),
  quantity: integer("quantity").notNull(),
});

// --- Returns (คืนอะไหล่) ---
export const returns = pgTable("returns", {
  id: serial("id").primaryKey(),
  documentNo: varchar("document_no", { length: 100 }).notNull().unique(),
  returnDate: timestamp("return_date").defaultNow().notNull(),
  requisitionId: integer("requisition_id").references(() => requisitions.id), // อ้างอิงใบเบิก
  returnerId: integer("returner_id").references(() => employees.id).notNull(),
  receiverId: integer("receiver_id").references(() => employees.id).notNull(),
  remarks: text("remarks"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const returnItems = pgTable("return_items", {
  id: serial("id").primaryKey(),
  returnId: integer("return_id").references(() => returns.id).notNull(),
  partItemId: integer("part_item_id").references(() => partItems.id).notNull(),
  quantity: integer("quantity").notNull(),
  condition: varchar("condition", { length: 50 }).default("good"), // good, damaged
});

// --- Adjustments (ปรับปรุงสต็อค) ---
export const adjustments = pgTable("adjustments", {
  id: serial("id").primaryKey(),
  documentNo: varchar("document_no", { length: 100 }).notNull().unique(),
  adjustmentDate: timestamp("adjustment_date").defaultNow().notNull(),
  adjusterId: integer("adjuster_id").references(() => employees.id).notNull(),
  partItemId: integer("part_item_id").references(() => partItems.id).notNull(),
  oldQuantity: integer("old_quantity").notNull(),
  newQuantity: integer("new_quantity").notNull(),
  reason: text("reason"), // e.g., 'stock take', 'damaged', 'lost'
  createdAt: timestamp("created_at").defaultNow(),
});

// --- Relations ---

export const rolesRelations = relations(roles, ({ many }) => ({
  employees: many(employees),
}));

export const employeesRelations = relations(employees, ({ one, many }) => ({
  role: one(roles, {
    fields: [employees.roleId],
    references: [roles.id],
  }),
  receives: many(receives),
  requisitions: many(requisitions, { relationName: "requester" }),
  approvedRequisitions: many(requisitions, { relationName: "approver" }),
  returns: many(returns, { relationName: "returner" }),
  receivedReturns: many(returns, { relationName: "receiver" }),
  adjustments: many(adjustments),
}));

export const vehiclesRelations = relations(vehicles, ({ many }) => ({
  requisitions: many(requisitions),
}));

export const partItemsRelations = relations(partItems, ({ many }) => ({
  receiveItems: many(receiveItems),
  requisitionItems: many(requisitionItems),
  returnItems: many(returnItems),
  adjustments: many(adjustments),
}));

export const receivesRelations = relations(receives, ({ one, many }) => ({
  receiver: one(employees, {
    fields: [receives.receiverId],
    references: [employees.id],
  }),
  items: many(receiveItems),
}));

export const receiveItemsRelations = relations(receiveItems, ({ one }) => ({
  receive: one(receives, {
    fields: [receiveItems.receiveId],
    references: [receives.id],
  }),
  partItem: one(partItems, {
    fields: [receiveItems.partItemId],
    references: [partItems.id],
  }),
}));

export const requisitionsRelations = relations(requisitions, ({ one, many }) => ({
  vehicle: one(vehicles, {
    fields: [requisitions.vehicleId],
    references: [vehicles.id],
  }),
  requester: one(employees, {
    fields: [requisitions.requesterId],
    references: [employees.id],
    relationName: "requester",
  }),
  approver: one(employees, {
    fields: [requisitions.approverId],
    references: [employees.id],
    relationName: "approver",
  }),
  items: many(requisitionItems),
  returns: many(returns),
}));

export const requisitionItemsRelations = relations(requisitionItems, ({ one }) => ({
  requisition: one(requisitions, {
    fields: [requisitionItems.requisitionId],
    references: [requisitions.id],
  }),
  partItem: one(partItems, {
    fields: [requisitionItems.partItemId],
    references: [partItems.id],
  }),
}));

export const returnsRelations = relations(returns, ({ one, many }) => ({
  requisition: one(requisitions, {
    fields: [returns.requisitionId],
    references: [requisitions.id],
  }),
  returner: one(employees, {
    fields: [returns.returnerId],
    references: [employees.id],
    relationName: "returner",
  }),
  receiver: one(employees, {
    fields: [returns.receiverId],
    references: [employees.id],
    relationName: "receiver",
  }),
  items: many(returnItems),
}));

export const returnItemsRelations = relations(returnItems, ({ one }) => ({
  return: one(returns, {
    fields: [returnItems.returnId],
    references: [returns.id],
  }),
  partItem: one(partItems, {
    fields: [returnItems.partItemId],
    references: [partItems.id],
  }),
}));

export const adjustmentsRelations = relations(adjustments, ({ one }) => ({
  adjuster: one(employees, {
    fields: [adjustments.adjusterId],
    references: [employees.id],
  }),
  partItem: one(partItems, {
    fields: [adjustments.partItemId],
    references: [partItems.id],
  }),
}));
