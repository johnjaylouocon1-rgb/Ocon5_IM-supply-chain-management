import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import * as suppliersRoutes from "./routes/suppliers";
import * as productsRoutes from "./routes/products";
import * as purchaseOrderRoutes from "./routes/purchaseorders";
import { getDatabase } from "./db";

let dbInitialized = false;

// Middleware to ensure database is initialized
const ensureDbInitialized = async (req: any, res: any, next: any) => {
  if (!dbInitialized) {
    try {
      await getDatabase();
      dbInitialized = true;
    } catch (error) {
      console.error("Failed to initialize database:", error);
      return res.status(500).json({ error: "Database initialization failed" });
    }
  }
  next();
};

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(ensureDbInitialized);

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Supplier routes
  app.get("/api/suppliers", suppliersRoutes.getSuppliers);
  app.get("/api/suppliers/:id", suppliersRoutes.getSupplierById);
  app.post("/api/suppliers", suppliersRoutes.createSupplier);
  app.put("/api/suppliers/:id", suppliersRoutes.updateSupplier);
  app.delete("/api/suppliers/:id", suppliersRoutes.deleteSupplier);

  // Product routes
  app.get("/api/products", productsRoutes.getProducts);
  app.get("/api/products/:id", productsRoutes.getProductById);
  app.post("/api/products", productsRoutes.createProduct);
  app.put("/api/products/:id", productsRoutes.updateProduct);
  app.delete("/api/products/:id", productsRoutes.deleteProduct);

  // Purchase Order routes
  app.get("/api/purchaseorders", purchaseOrderRoutes.getPurchaseOrders);
  app.get("/api/purchaseorders/:id", purchaseOrderRoutes.getPurchaseOrderById);
  app.post("/api/purchaseorders", purchaseOrderRoutes.createPurchaseOrder);
  app.put("/api/purchaseorders/:id", purchaseOrderRoutes.updatePurchaseOrder);
  app.delete("/api/purchaseorders/:id", purchaseOrderRoutes.deletePurchaseOrder);

  return app;
}
