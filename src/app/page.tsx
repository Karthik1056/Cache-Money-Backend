const routes = [
  { method: 'GET', path: '/api/health', desc: 'Database & API health check' },
  { method: 'GET', path: '/api/overview', desc: 'Dashboard totals, budget meters, latest items' },
  { method: 'GET / POST', path: '/api/transactions', desc: 'List or create transactions & update balance' },
  { method: 'DELETE', path: '/api/transactions/[id]', desc: 'Soft-delete transaction & reverse balance' },
  { method: 'GET / POST', path: '/api/accounts', desc: 'List or create asset/liability accounts' },
  { method: 'DELETE', path: '/api/accounts/[id]', desc: 'Soft-delete an account' },
  { method: 'GET / POST', path: '/api/categories', desc: 'List or create income/expense categories' },
  { method: 'DELETE', path: '/api/categories/[id]', desc: 'Soft-delete a category' },
  { method: 'GET / POST', path: '/api/budgets', desc: 'Monthly category caps & spend progress' },
  { method: 'GET / POST', path: '/api/bills', desc: 'List or create utility bills' },
  { method: 'PATCH', path: '/api/bills/[id]/pay', desc: 'Pay bill & record expense transaction' },
  { method: 'DELETE', path: '/api/bills/[id]', desc: 'Delete a bill' },
  { method: 'GET / POST', path: '/api/savings', desc: 'Wishlist & cooling-off savings goals' },
  { method: 'PATCH / DELETE', path: '/api/savings/[id]', desc: 'Update goal status or soft-delete' },
  { method: 'GET / POST', path: '/api/reminders', desc: 'Subscriptions & recurring reminders' },
  { method: 'PATCH / DELETE', path: '/api/reminders/[id]', desc: 'Toggle active state or soft-delete' },
  { method: 'GET / PATCH', path: '/api/notifications', desc: 'List notifications or mark all read' },
  { method: 'PATCH / DELETE', path: '/api/notifications/[id]', desc: 'Mark single notification read or delete' },
  { method: 'GET', path: '/api/reports', desc: '50/30/20 intent breakdown & account balances' },
  { method: 'GET / POST', path: '/api/rules', desc: 'Auto-categorization keyword rules' },
  { method: 'DELETE', path: '/api/rules/[id]', desc: 'Delete a keyword rule' },
];

export default function HomePage() {
  return (
    <main style={{ maxWidth: 920, margin: '0 auto', padding: '40px 20px' }}>
      <div
        style={{
          borderRadius: 24,
          border: '1px solid rgba(255,255,255,0.1)',
          background: 'rgba(17,26,37,0.9)',
          padding: 28,
        }}
      >
        <div style={{ fontSize: 12, letterSpacing: 2.4, textTransform: 'uppercase', color: '#94a3b8' }}>
          CacheMoney Flutter Backend
        </div>
        <h1 style={{ margin: '8px 0 6px', fontSize: 28, fontWeight: 700 }}>
          Mobile REST API Gateway
        </h1>
        <p style={{ margin: 0, color: '#94a3b8', fontSize: 14 }}>
          Single-page status &amp; route index for <code style={{ color: '#e2e8f0' }}>cache-money-mobile</code>.
        </p>

        <div style={{ marginTop: 24, display: 'grid', gap: 10 }}>
          {routes.map((r) => (
            <div
              key={r.path}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '12px 16px',
                borderRadius: 14,
                background: '#16212d',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '4px 8px',
                    borderRadius: 8,
                    background: '#2f56ff',
                    color: '#fff',
                  }}
                >
                  {r.method}
                </span>
                <code style={{ fontSize: 13, color: '#f8fafc' }}>{r.path}</code>
              </div>
              <span style={{ fontSize: 13, color: '#94a3b8' }}>{r.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
