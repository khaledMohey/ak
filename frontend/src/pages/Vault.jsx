import { useEffect, useState } from 'react'
import { api, unwrapList } from '../api'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'

const expenseEmpty = { description: '', category: '', amount: '', occurred_at: '', notes: '' }
const vaultEmpty = { type: 'income', amount: '', category: '', description: '', occurred_at: '' }

export default function Vault() {
  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState([])
  const [expenses, setExpenses] = useState([])
  const [expenseForm, setExpenseForm] = useState(expenseEmpty)
  const [vaultForm, setVaultForm] = useState(vaultEmpty)
  const [openExpense, setOpenExpense] = useState(false)
  const [openVault, setOpenVault] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    const [summary, tx, ex] = await Promise.all([
      api('/vault/summary/'),
      api('/vault/'),
      api('/expenses/'),
    ])
    setBalance(summary.balance)
    setTransactions(unwrapList(tx))
    setExpenses(unwrapList(ex))
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [])

  async function saveExpense(e) {
    e.preventDefault()
    try {
      await api('/expenses/', {
        method: 'POST',
        body: {
          ...expenseForm,
          amount: expenseForm.amount,
          occurred_at: expenseForm.occurred_at || undefined,
        },
      })
      setOpenExpense(false)
      setExpenseForm(expenseEmpty)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function saveVault(e) {
    e.preventDefault()
    try {
      await api('/vault/', {
        method: 'POST',
        body: {
          ...vaultForm,
          amount: vaultForm.amount,
          occurred_at: vaultForm.occurred_at || undefined,
        },
      })
      setOpenVault(false)
      setVaultForm(vaultEmpty)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>الخزنة والمصاريف</h1>
          <p>رصيد الشركة وحركة الوارد والصادر</p>
        </div>
        <div className="actions">
          <button className="btn secondary" type="button" onClick={() => setOpenVault(true)}>حركة يدوية</button>
          <button className="btn" type="button" onClick={() => setOpenExpense(true)}>مصروف جديد</button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="stat" style={{ marginBottom: '1rem', maxWidth: 320 }}>
        <div className="label">رصيد الخزنة</div>
        <div className="value">{Number(balance).toLocaleString('ar-EG')}</div>
      </div>

      <div className="grid grid-2">
        <div className="panel table-wrap">
          <h2>حركات الخزنة</h2>
          <table>
            <thead>
              <tr>
                <th>النوع</th>
                <th>المبلغ</th>
                <th>التصنيف</th>
                <th>الوصف</th>
                <th>التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td><StatusBadge status={t.type} /></td>
                  <td>{Number(t.amount).toLocaleString('ar-EG')}</td>
                  <td>{t.category || '—'}</td>
                  <td>{t.description || '—'}</td>
                  <td>{t.occurred_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!transactions.length && <div className="empty">لا حركات</div>}
        </div>

        <div className="panel table-wrap">
          <h2>المصاريف</h2>
          <table>
            <thead>
              <tr>
                <th>الوصف</th>
                <th>الفئة</th>
                <th>المبلغ</th>
                <th>التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((ex) => (
                <tr key={ex.id}>
                  <td>{ex.description}</td>
                  <td>{ex.category || '—'}</td>
                  <td>{Number(ex.amount).toLocaleString('ar-EG')}</td>
                  <td>{ex.occurred_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!expenses.length && <div className="empty">لا مصاريف</div>}
        </div>
      </div>

      {openExpense && (
        <Modal title="مصروف جديد" onClose={() => setOpenExpense(false)}>
          <form onSubmit={saveExpense}>
            <div className="form-grid">
              <label className="full">
                الوصف
                <input value={expenseForm.description} onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })} required />
              </label>
              <label>
                الفئة
                <input value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })} />
              </label>
              <label>
                المبلغ
                <input type="number" step="0.01" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} required />
              </label>
              <label>
                التاريخ
                <input type="date" value={expenseForm.occurred_at} onChange={(e) => setExpenseForm({ ...expenseForm, occurred_at: e.target.value })} />
              </label>
            </div>
            <div className="modal-actions">
              <button className="btn secondary" type="button" onClick={() => setOpenExpense(false)}>إلغاء</button>
              <button className="btn" type="submit">حفظ</button>
            </div>
          </form>
        </Modal>
      )}

      {openVault && (
        <Modal title="حركة خزنة يدوية" onClose={() => setOpenVault(false)}>
          <form onSubmit={saveVault}>
            <div className="form-grid">
              <label>
                النوع
                <select value={vaultForm.type} onChange={(e) => setVaultForm({ ...vaultForm, type: e.target.value })}>
                  <option value="income">وارد</option>
                  <option value="expense">صادر</option>
                </select>
              </label>
              <label>
                المبلغ
                <input type="number" step="0.01" value={vaultForm.amount} onChange={(e) => setVaultForm({ ...vaultForm, amount: e.target.value })} required />
              </label>
              <label>
                التصنيف
                <input value={vaultForm.category} onChange={(e) => setVaultForm({ ...vaultForm, category: e.target.value })} />
              </label>
              <label>
                التاريخ
                <input type="date" value={vaultForm.occurred_at} onChange={(e) => setVaultForm({ ...vaultForm, occurred_at: e.target.value })} />
              </label>
              <label className="full">
                الوصف
                <input value={vaultForm.description} onChange={(e) => setVaultForm({ ...vaultForm, description: e.target.value })} />
              </label>
            </div>
            <div className="modal-actions">
              <button className="btn secondary" type="button" onClick={() => setOpenVault(false)}>إلغاء</button>
              <button className="btn" type="submit">حفظ</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
