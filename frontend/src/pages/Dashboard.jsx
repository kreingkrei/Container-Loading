import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Ship, Package, Box, BarChart3, TrendingUp,
  ArrowRight, Clock, CheckCircle, AlertCircle,
} from 'lucide-react';
import { useShipmentsStore } from '../store/shipmentsStore';
import { useContainersStore } from '../store/containersStore';
import { useItemsStore } from '../store/itemsStore';
import StatCard from '../components/ui/StatCard';
import StatusChip from '../components/ui/StatusChip';
import { PageLoader } from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import ErrorAlert from '../components/ui/ErrorAlert';

export default function Dashboard() {
  const { dashboard, shipments, loading, error, fetchDashboard, fetch: fetchShipments } = useShipmentsStore();
  const { containers, fetch: fetchContainers } = useContainersStore();
  const { items, fetch: fetchItems } = useItemsStore();

  useEffect(() => {
    fetchDashboard();
    fetchShipments();
    fetchContainers();
    fetchItems();
  }, []);

  if (loading && !dashboard) return <PageLoader />;

  const optimizedCount = shipments.filter(s => s.status === 'OPTIMIZED' || s.status === 'CONFIRMED' || s.status === 'SHIPPED').length;

  return (
    <div className="p-5 space-y-6 max-w-screen-2xl mx-auto animate-fade-in">
      {error && <ErrorAlert message={error} />}

      {/* Page title */}
      <div>
        <h1 className="text-lg font-bold text-white">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">Overview of your cargo loading operations</p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" data-tour-id="dashboard-kpis">
        <StatCard
          icon={Ship}
          label="Total Shipments"
          value={dashboard?.totalShipments ?? shipments.length}
          sub={`${optimizedCount} optimized`}
          color="blue"
        />
        <StatCard
          icon={Box}
          label="Containers"
          value={containers.length}
          sub="available templates"
          color="cyan"
        />
        <StatCard
          icon={Package}
          label="Item Types"
          value={items.length}
          sub="in catalog"
          color="green"
        />
        <StatCard
          icon={BarChart3}
          label="Avg Vol. Util."
          value={dashboard ? `${dashboard.avgVolumeUtilization.toFixed(1)}%` : '—'}
          sub={dashboard ? `Wt: ${dashboard.avgWeightUtilization.toFixed(1)}%` : 'No plans yet'}
          color="orange"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Recent Load Plans */}
        <div className="xl:col-span-2 card overflow-hidden" data-tour-id="dashboard-recent-plans">
          <div className="flex items-center justify-between px-5 py-4 border-b border-surface-border">
            <h2 className="font-semibold text-white flex items-center gap-2 text-sm">
              <Clock size={15} className="text-slate-400" />
              Recent Load Plans
            </h2>
            <Link to="/shipments" className="text-xs text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>

          {!dashboard?.recentPlans?.length ? (
            <div className="p-6">
              <EmptyState
                icon={BarChart3}
                title="No load plans yet"
                description="Optimize a shipment to generate your first loading plan."
                action={
                  <Link to="/shipments" className="btn btn-primary text-xs px-4 py-2">
                    Go to Shipments
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-surface-border">
              {dashboard.recentPlans.map((plan) => {
                const vol = plan.volumeUtilization ?? 0;
                const wt  = plan.weightUtilization ?? 0;
                const volColor = vol >= 80 ? 'text-green-400' : vol >= 50 ? 'text-yellow-400' : 'text-slate-400';
                return (
                  <div key={plan.id}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-hover transition-colors group">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-200 truncate">{plan.shipment.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {plan.shipment.container?.name || 'Container'}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right hidden sm:block">
                        <p className={`text-sm font-bold tabular-nums ${volColor}`}>{vol.toFixed(1)}%</p>
                        <p className="text-xs text-slate-500">volume</p>
                      </div>
                      <div className="text-right hidden sm:block">
                        <p className="text-sm font-bold tabular-nums text-blue-400">{wt.toFixed(1)}%</p>
                        <p className="text-xs text-slate-500">weight</p>
                      </div>
                      <StatusChip status={plan.shipment.status} />
                      <Link
                        to={`/shipments/${plan.shipment.id}/plan`}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-white hover:bg-surface-hover transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick nav */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-surface-border">
            <h2 className="font-semibold text-white text-sm">Quick Access</h2>
          </div>
          <div className="p-4 space-y-2">
            {[
              { to: '/shipments', icon: Ship, label: 'Shipments', desc: `${shipments.length} total`, color: 'blue' },
              { to: '/items',     icon: Package, label: 'Items',  desc: `${items.length} item types`, color: 'green' },
              { to: '/containers',icon: Box, label: 'Containers', desc: `${containers.length} templates`, color: 'cyan' },
            ].map(({ to, icon: Icon, label, desc, color }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-hover transition-colors group"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  color === 'blue'  ? 'bg-blue-500/15 text-blue-400' :
                  color === 'green' ? 'bg-green-500/15 text-green-400' :
                                     'bg-cyan-500/15 text-cyan-400'
                }`}>
                  <Icon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-200">{label}</p>
                  <p className="text-xs text-slate-500">{desc}</p>
                </div>
                <ArrowRight size={13} className="text-slate-600 group-hover:text-slate-400 transition-colors shrink-0" />
              </Link>
            ))}
          </div>

          {/* Status summary */}
          <div className="px-5 py-4 border-t border-surface-border">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Shipment Status</p>
            <div className="space-y-2">
              {[
                { status: 'OPTIMIZED', icon: CheckCircle, color: 'text-blue-400', count: shipments.filter(s => s.status === 'OPTIMIZED').length },
                { status: 'CONFIRMED', icon: CheckCircle, color: 'text-green-400', count: shipments.filter(s => s.status === 'CONFIRMED').length },
                { status: 'DRAFT',     icon: AlertCircle, color: 'text-slate-400', count: shipments.filter(s => s.status === 'DRAFT').length },
                { status: 'SHIPPED',   icon: TrendingUp,  color: 'text-purple-400', count: shipments.filter(s => s.status === 'SHIPPED').length },
              ].filter(s => s.count > 0).map(({ status, icon: Icon, color, count }) => (
                <div key={status} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Icon size={12} className={color} />
                    <span className="text-slate-400 capitalize">{status.toLowerCase()}</span>
                  </div>
                  <span className="font-semibold text-slate-300 tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
