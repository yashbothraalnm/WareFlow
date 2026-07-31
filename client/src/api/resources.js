import { api } from "./client";

// ---- Colors ----
export async function getColors() {
  const res = await api.get("/colors");
  return res.data.items;
}

export async function createColor(payload) {
  const res = await api.post("/colors", payload);
  return res.data.color;
}

// ---- Warehouses (shops) ----
export async function getWarehouses() {
  const res = await api.get("/warehouses");
  return res.data.items;
}

export async function createWarehouse(payload) {
  const res = await api.post("/warehouses", payload);
  return res.data.warehouse;
}

// ---- Customers ----
export async function getCustomers(search = "") {
  const res = await api.get("/customers", { params: search ? { search } : {} });
  return res.data.items;
}

export async function createCustomer(payload) {
  const res = await api.post("/customers", payload);
  return res.data.customer;
}

// ---- Takka / stock ----
export async function getStockLevels(params = {}) {
  const res = await api.get("/takka/levels", { params });
  return res.data.items;
}

export async function getAvailablePieces(warehouseId, colorId) {
  const res = await api.get("/takka/available", { params: { warehouseId, colorId } });
  return res.data.items;
}

export async function stockIn(payload) {
  const res = await api.post("/takka/stock-in", payload);
  return res.data;
}

export async function transferStock(payload) {
  const res = await api.post("/takka/transfer", payload);
  return res.data;
}

// ---- Orders ----
export async function getOrders(params = {}) {
  const res = await api.get("/orders", { params });
  return res.data;
}

export async function getDispatchQueue() {
  const res = await api.get("/orders/dispatch-queue");
  return res.data.items;
}

export async function getOrderDetail(id) {
  const res = await api.get(`/orders/${id}`);
  return res.data.order;
}

export async function createOrder(payload) {
  const res = await api.post("/orders", payload);
  return res.data.order;
}

export async function fulfillOrder(id, allocations) {
  const res = await api.post(`/orders/${id}/fulfill`, { allocations });
  return res.data.order;
}

export async function cancelOrder(id) {
  await api.post(`/orders/${id}/cancel`);
}

// ---- Dashboard ----
export async function getDashboardStats() {
  const res = await api.get("/dashboard/stats");
  return res.data;
}

export async function getColorBreakdown(warehouseId) {
  const res = await api.get("/dashboard/color-breakdown", {
    params: warehouseId ? { warehouseId } : {},
  });
  return res.data.items;
}
