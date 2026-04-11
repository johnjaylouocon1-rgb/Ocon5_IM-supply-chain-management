import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, Truck, ShoppingCart, TrendingUp, Plus, Settings } from "lucide-react";

interface Stats {
  supplierCount: number;
  productCount: number;
  purchaseOrderCount: number;
  totalSpend: number;
}

export default function Index() {
  const [stats, setStats] = useState<Stats>({
    supplierCount: 0,
    productCount: 0,
    purchaseOrderCount: 0,
    totalSpend: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [suppliers, products, orders] = await Promise.all([
        fetch("/api/suppliers").then((r) => r.json()),
        fetch("/api/products").then((r) => r.json()),
        fetch("/api/purchaseorders").then((r) => r.json()),
      ]);

      const totalSpend = orders.reduce(
        (sum: number, order: any) => sum + (order.total_amount || 0),
        0
      );

      setStats({
        supplierCount: suppliers.length,
        productCount: products.length,
        purchaseOrderCount: orders.length,
        totalSpend,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50 border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-600 to-cyan-600 p-2 rounded-lg">
                <Truck className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Supply Chain Manager
                </h1>
                <p className="text-sm text-gray-500">Enterprise Management System</p>
              </div>
            </div>
            <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <Settings className="w-6 h-6 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Welcome Section */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Dashboard
          </h2>
          <p className="text-gray-600">
            Manage your suppliers, products, and purchase orders efficiently
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {/* Suppliers Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Truck className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                Active
              </span>
            </div>
            <h3 className="text-gray-600 text-sm font-medium mb-1">
              Suppliers
            </h3>
            <p className="text-3xl font-bold text-gray-900 mb-2">
              {stats.supplierCount}
            </p>
            <p className="text-xs text-gray-500">
              {loading ? "Loading..." : "Total registered suppliers"}
            </p>
          </div>

          {/* Products Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-cyan-100 p-3 rounded-lg">
                <Package className="w-6 h-6 text-cyan-600" />
              </div>
              <span className="text-xs font-semibold text-cyan-600 bg-cyan-50 px-2 py-1 rounded">
                Inventory
              </span>
            </div>
            <h3 className="text-gray-600 text-sm font-medium mb-1">
              Products
            </h3>
            <p className="text-3xl font-bold text-gray-900 mb-2">
              {stats.productCount}
            </p>
            <p className="text-xs text-gray-500">
              {loading ? "Loading..." : "Items in catalog"}
            </p>
          </div>

          {/* Purchase Orders Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-indigo-100 p-3 rounded-lg">
                <ShoppingCart className="w-6 h-6 text-indigo-600" />
              </div>
              <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                Orders
              </span>
            </div>
            <h3 className="text-gray-600 text-sm font-medium mb-1">
              Purchase Orders
            </h3>
            <p className="text-3xl font-bold text-gray-900 mb-2">
              {stats.purchaseOrderCount}
            </p>
            <p className="text-xs text-gray-500">
              {loading ? "Loading..." : "Total orders"}
            </p>
          </div>

          {/* Total Spend Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-green-100 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-1 rounded">
                Spend
              </span>
            </div>
            <h3 className="text-gray-600 text-sm font-medium mb-1">
              Total Spend
            </h3>
            <p className="text-3xl font-bold text-gray-900 mb-2">
              ${stats.totalSpend.toFixed(2)}
            </p>
            <p className="text-xs text-gray-500">
              {loading ? "Loading..." : "Across all orders"}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Suppliers Section */}
          <Link
            to="/suppliers"
            className="group bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg p-8 text-white hover:shadow-xl transition-all hover:scale-105"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="bg-white/20 p-3 rounded-lg group-hover:bg-white/30 transition-colors">
                <Truck className="w-8 h-8" />
              </div>
              <Plus className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <h3 className="text-xl font-bold mb-2">Supplier Management</h3>
            <p className="text-blue-100 text-sm mb-4">
              Manage your supplier database, contacts, and relationships
            </p>
            <div className="inline-flex items-center gap-2 text-sm font-semibold">
              Manage <span className="group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </Link>

          {/* Products Section */}
          <Link
            to="/products"
            className="group bg-gradient-to-br from-cyan-600 to-cyan-700 rounded-xl shadow-lg p-8 text-white hover:shadow-xl transition-all hover:scale-105"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="bg-white/20 p-3 rounded-lg group-hover:bg-white/30 transition-colors">
                <Package className="w-8 h-8" />
              </div>
              <Plus className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <h3 className="text-xl font-bold mb-2">Product Catalog</h3>
            <p className="text-cyan-100 text-sm mb-4">
              Track products, inventory levels, and supplier mappings
            </p>
            <div className="inline-flex items-center gap-2 text-sm font-semibold">
              Manage <span className="group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </Link>

          {/* Purchase Orders Section */}
          <Link
            to="/purchaseorders"
            className="group bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-xl shadow-lg p-8 text-white hover:shadow-xl transition-all hover:scale-105"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="bg-white/20 p-3 rounded-lg group-hover:bg-white/30 transition-colors">
                <ShoppingCart className="w-8 h-8" />
              </div>
              <Plus className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <h3 className="text-xl font-bold mb-2">Purchase Orders</h3>
            <p className="text-indigo-100 text-sm mb-4">
              Create and track purchase orders, deliveries, and payments
            </p>
            <div className="inline-flex items-center gap-2 text-sm font-semibold">
              Manage <span className="group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p className="text-center text-gray-500 text-sm">
            © 2024 Supply Chain Management System. Built with modern enterprise standards.
          </p>
        </div>
      </footer>
    </div>
  );
}
