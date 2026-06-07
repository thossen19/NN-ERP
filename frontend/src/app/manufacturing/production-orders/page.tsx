'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export const dynamic = 'force-dynamic'
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'react-hot-toast';

const WO_ADVANCED = 0;
const WO_ASSEMBLY = 1;
const WO_UNASSEMBLY = 2;

const woTypes: Record<number, string> = {
  [WO_ADVANCED]: 'Advanced',
  [WO_ASSEMBLY]: 'Assembly',
  [WO_UNASSEMBLY]: 'Unassembly',
};

interface ManufacturedItem {
  stock_id: string;
  description: string;
  units: string;
  labour_cost: number;
  overhead_cost: number;
}

interface Location {
  loc_code: string;
  location_name: string;
}

interface GlAccount {
  account_code: string;
  account_name: string;
}

interface WorkOrder {
  id: number;
  wo_ref: string;
  stock_id: string;
  StockItemName: string;
  loc_code: string;
  location_name: string;
  units_reqd: number;
  units_issued: number;
  released: number;
  released_date: string | null;
  closed: number;
  type: number;
  date_: string;
  required_by: string;
  additional_costs: number;
  labour_cost: number;
  cr_lab_acc: string;
  cr_acc: string;
  memo_: string;
}

export default function WorkOrderEntryPage() {
  const { user } = useAuth();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null);
  const [manufacturedItems, setManufacturedItems] = useState<ManufacturedItem[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [glAccounts, setGlAccounts] = useState<GlAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [woRef, setWoRef] = useState('');
  const [woType, setWoType] = useState(WO_ASSEMBLY);
  const [stockId, setStockId] = useState('');
  const [stockLocation, setStockLocation] = useState('1');
  const [quantity, setQuantity] = useState('');
  const [dateStr, setDateStr] = useState(new Date().toISOString().split('T')[0]);
  const [requDate, setRequDate] = useState('');
  const [labour, setLabour] = useState('');
  const [crLabAcc, setCrLabAcc] = useState('6000');
  const [costs, setCosts] = useState('');
  const [crAcc, setCrAcc] = useState('6200');
  const [memo, setMemo] = useState('');

  const [successView, setSuccessView] = useState<{ type: string; id: number; woType: number; dateStr: string; woRef: string } | null>(null);

  useEffect(() => {
    fetchManufacturedItems();
    fetchLocations();
    fetchGlAccounts();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const transNo = params.get('trans_no');
    if (transNo) {
      if (/^\d+$/.test(transNo)) {
        setSelectedId(parseInt(transNo));
      } else {
        setWoRef(transNo);
        fetchWorkOrderByRef(transNo);
      }
    }
  }, []);

  useEffect(() => {
    if (selectedId) fetchWorkOrder(selectedId);
  }, [selectedId]);

  const fetchManufacturedItems = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/manufacturing/bom?manufactured=1', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setManufacturedItems(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchLocations = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/inventory-locations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setLocations(data.locations || data);
      }
    } catch (e) { console.error(e); }
  };

  const fetchGlAccounts = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/manufacturing/production-orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.gl_accounts) setGlAccounts(data.gl_accounts);
      }
    } catch (e) { console.error(e); }
  };

  const fetchWorkOrderByRef = async (ref: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/manufacturing/production-orders?reference=${encodeURIComponent(ref)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const wo = await res.json();
        applyWorkOrder(wo);
      } else {
        toast.error('Work order not found');
      }
    } catch (e) { toast.error('Failed to load work order'); }
  };

  const applyWorkOrder = (wo: any) => {
    setWorkOrder(wo);
    setWoRef(wo.wo_ref);
    setSelectedId(wo.id);
    setWoType(wo.type);
    setStockId(wo.stock_id);
    setStockLocation(wo.loc_code);
    setQuantity(wo.units_reqd.toString());
    setDateStr(wo.date_);
    setRequDate(wo.required_by);
    setLabour(wo.labour_cost.toString());
    setCrLabAcc(wo.cr_lab_acc);
    setCosts(wo.additional_costs.toString());
    setCrAcc(wo.cr_acc);
    setMemo(wo.memo_);
  };

  const fetchWorkOrder = async (id: number | string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/manufacturing/production-orders?id=${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const wo = await res.json();
        applyWorkOrder(wo);
      } else {
        toast.error('Work order not found');
        setSelectedId(null);
      }
    } catch (e) { toast.error('Failed to load work order'); }
  };

  const getNextRef = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/manufacturing/production-orders?orders=1', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const max = data.reduce((m: number, o: WorkOrder) => Math.max(m, parseInt(o.wo_ref.replace('WO-', '')) || 0), 0);
        setWoRef(`WO-${String(max + 1).padStart(4, '0')}`);
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (!selectedId) getNextRef();
  }, [selectedId]);

  const handleTypeChange = (newType: string) => {
    const t = parseInt(newType);
    setWoType(t);
    if (t !== WO_ADVANCED) {
      setRequDate('');
      const item = manufacturedItems.find(i => i.stock_id === stockId);
      if (item) {
        setLabour(t === WO_ASSEMBLY ? item.labour_cost.toString() : '0');
        setCosts(t === WO_ASSEMBLY ? item.overhead_cost.toString() : '0');
      }
    }
  };

  const handleItemChange = (newStockId: string) => {
    setStockId(newStockId);
    const item = manufacturedItems.find(i => i.stock_id === newStockId);
    if (item && woType !== WO_ADVANCED) {
      setLabour(woType === WO_ASSEMBLY ? item.labour_cost.toString() : '0');
      setCosts(woType === WO_ASSEMBLY ? item.overhead_cost.toString() : '0');
    }
  };

  const validate = () => {
    if (!quantity || parseFloat(quantity) <= 0) {
      toast.error('The quantity entered is invalid or less than zero.');
      return false;
    }
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      toast.error('The date entered is in an invalid format.');
      return false;
    }
    if (woType !== WO_ADVANCED) {
      const lab = labour !== '' ? parseFloat(labour) : 0;
      const cos = costs !== '' ? parseFloat(costs) : 0;
      if (lab < 0) { toast.error('The labour cost entered is invalid or less than zero.'); return false; }
      if (cos < 0) { toast.error('The cost entered is invalid or less than zero.'); return false; }
    } else {
      if (requDate && !/^\d{4}-\d{2}-\d{2}$/.test(requDate)) {
        toast.error('The date entered is in an invalid format.');
        return false;
      }
    }
    return true;
  };

  const handleAdd = async () => {
    if (!validate()) return;
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const body: any = {
        stock_id: stockId,
        StockLocation: stockLocation,
        quantity: parseFloat(quantity),
        type: woType,
        date_: dateStr,
        memo_: memo,
      };
      if (woType !== WO_ADVANCED) {
        body.Labour = labour !== '' ? parseFloat(labour) : 0;
        body.Costs = costs !== '' ? parseFloat(costs) : 0;
        body.cr_lab_acc = crLabAcc;
        body.cr_acc = crAcc;
      } else {
        body.RequDate = requDate;
      }

      const res = await fetch('/api/manufacturing/production-orders', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const data = await res.json();
        setSuccessView({ type: 'added', id: data.id, woType: data.type, dateStr: data.date_, woRef: data.wo_ref });
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to add work order');
      }
    } catch (e) { toast.error('Failed to add work order'); }
    finally { setProcessing(false); }
  };

  const handleUpdate = async () => {
    if (!validate()) return;
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const body: any = {
        StockLocation: stockLocation,
        quantity: parseFloat(quantity),
        date_: dateStr,
        memo_: memo,
      };
      if (woType === WO_ADVANCED) {
        body.RequDate = requDate;
      }

      const res = await fetch(`/api/manufacturing/production-orders?id=${selectedId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setSuccessView({ type: 'updated', id: selectedId!, woType, dateStr, woRef });
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to update work order');
      }
    } catch (e) { toast.error('Failed to update work order'); }
    finally { setProcessing(false); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this work order?')) return;
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/manufacturing/production-orders?id=${selectedId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setSuccessView({ type: 'deleted', id: selectedId!, woType, dateStr, woRef });
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to delete work order');
      }
    } catch (e) { toast.error('Failed to delete work order'); }
    finally { setProcessing(false); }
  };

  const handleClose = async () => {
    if (!window.confirm('Close this work order?')) return;
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/manufacturing/production-orders`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedId, action: 'close' }),
      });

      if (res.ok) {
        setSuccessView({ type: 'closed', id: selectedId!, woType, dateStr, woRef });
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to close work order');
      }
    } catch (e) { toast.error('Failed to close work order'); }
    finally { setProcessing(false); }
  };

  const stbStyle: React.CSSProperties = {
    padding: '0.35rem',
    border: '1px solid #ccc',
    fontSize: '1rem',
    width: '100%',
    boxSizing: 'border-box',
  };
  const lblStyle: React.CSSProperties = {
    fontWeight: 600,
    whiteSpace: 'nowrap',
    paddingRight: '0.5rem',
    verticalAlign: 'top',
    paddingTop: '0.4rem',
    textAlign: 'right',
  };
  const cellStyle: React.CSSProperties = {
    padding: '0.25rem',
    verticalAlign: 'top',
  };
  const fieldWidth: React.CSSProperties = { width: '250px' };
  const fieldWidthBig: React.CSSProperties = { width: '380px' };
  const fieldWidthSmall: React.CSSProperties = { width: '120px' };

  if (successView) {
    const stype = 28;
    return (
      <div style={{ padding: '1rem' }}>
        {successView.type === 'added' && (
          <>
            <div style={{ textAlign: 'center', fontWeight: 600, fontSize: '1.1rem', color: '#28a745', marginBottom: '1rem' }}>
              The work order has been added.
            </div>
            <div style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
              <Link
                href={`/gl/view?type_id=${stype}&trans_no=${successView.id}`}
                style={{ color: '#007bff', textDecoration: 'none' }}
              >
                View this Work Order
              </Link>
            </div>
            {successView.woType !== WO_ADVANCED && (
              <>
                <div style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
                  <button
                    onClick={() => window.open(`/api/reports?report=work_order&id=${successView.id}`, '_blank')}
                    style={{ background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Print This Work Order
                  </button>
                  {' / '}
                  <button
                    onClick={() => toast('Email functionality not available in mock mode', { icon: 'ℹ️' })}
                    style={{ background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Email This Work Order
                  </button>
                </div>
                <div style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
                  <Link
                    href={`/gl/view?type_id=${stype}&trans_no=${successView.id}`}
                    style={{ color: '#007bff', textDecoration: 'none' }}
                  >
                    View the GL Journal Entries for this Work Order
                  </Link>
                </div>
                <div style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
                  <button
                    onClick={() => window.open(`/api/reports?report=702&from=${successView.dateStr}&to=${successView.dateStr}&type=${stype}`, '_blank')}
                    style={{ background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Print the GL Journal Entries for this Work Order
                  </button>
                </div>
                <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                  <Link
                    href={`/admin/attachments?filterType=${stype}&trans_no=${successView.id}`}
                    style={{ color: '#007bff', textDecoration: 'none' }}
                  >
                    Add an Attachment
                  </Link>
                </div>
              </>
            )}
          </>
        )}
        {successView.type === 'updated' && (
          <div style={{ textAlign: 'center', fontWeight: 600, fontSize: '1.1rem', color: '#28a745', marginBottom: '1rem' }}>
            The work order has been updated.
          </div>
        )}
        {successView.type === 'deleted' && (
          <div style={{ textAlign: 'center', fontWeight: 600, fontSize: '1.1rem', color: '#28a745', marginBottom: '1rem' }}>
            Work order has been deleted.
          </div>
        )}
        {successView.type === 'closed' && (
          <div style={{ textAlign: 'center', fontWeight: 600, fontSize: '1.1rem', color: '#28a745', marginBottom: '1rem' }}>
            This work order has been closed. There can be no more issues against it. #{successView.id}
          </div>
        )}
        <div style={{ textAlign: 'center', marginTop: '1rem' }}>
          <button
            onClick={() => {
              setSuccessView(null);
              setSelectedId(null);
              setWorkOrder(null);
              setWoRef('');
              setWoType(WO_ASSEMBLY);
              setStockId('');
              setStockLocation('1');
              setQuantity('');
              setDateStr(new Date().toISOString().split('T')[0]);
              setRequDate('');
              setLabour('');
              setCrLabAcc('6000');
              setCosts('');
              setCrAcc('6200');
              setMemo('');
            }}
            style={{ background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', textDecoration: 'underline', marginRight: '1rem' }}
          >
            Enter a new work order
          </button>
          <Link
            href="/manufacturing/search-work-orders"
            style={{ color: '#007bff', textDecoration: 'underline' }}
          >
            Select an existing work order
          </Link>
        </div>
      </div>
    );
  }

  const woTypeHidden = woType !== WO_ADVANCED;

  return (
    <div style={{ padding: '1rem' }}>
      <h2 style={{ marginBottom: '1.5rem' }}>Work Order Entry</h2>

      <form onSubmit={(e) => e.preventDefault()}>
        <table style={{ borderCollapse: 'collapse' }}>
          <tbody>
            {selectedId ? (
              <>
                <tr>
                  <td style={lblStyle}>Reference:</td>
                  <td style={cellStyle}>
                    <div style={{ ...stbStyle, ...fieldWidth, background: '#eee' }}>{woRef}</div>
                    <input type="hidden" name="wo_ref" value={woRef} />
                  </td>
                </tr>
                <tr>
                  <td style={lblStyle}>Type:</td>
                  <td style={cellStyle}>
                    <div style={{ ...stbStyle, ...fieldWidth, background: '#eee' }}>{woTypes[woType]}</div>
                    <input type="hidden" name="type" value={woType} />
                  </td>
                </tr>
              </>
            ) : (
              <>
                <tr>
                  <td style={lblStyle}>Reference:</td>
                  <td style={cellStyle}>
                    <input
                      type="text"
                      value={woRef}
                      onChange={(e) => setWoRef(e.target.value)}
                      style={{ ...stbStyle, ...fieldWidth }}
                    />
                  </td>
                </tr>
                <tr>
                  <td style={lblStyle}>Type:</td>
                  <td style={cellStyle}>
                    <select
                      value={woType}
                      onChange={(e) => handleTypeChange(e.target.value)}
                      style={{ ...stbStyle, ...fieldWidth }}
                    >
                      <option value={WO_ADVANCED}>Advanced</option>
                      <option value={WO_ASSEMBLY}>Assembly</option>
                      <option value={WO_UNASSEMBLY}>Unassembly</option>
                    </select>
                  </td>
                </tr>
              </>
            )}

            {selectedId && workOrder && workOrder.released ? (
              <>
                <tr>
                  <td style={lblStyle}>Item:</td>
                  <td style={cellStyle}>
                    <div style={{ ...stbStyle, ...fieldWidthBig, background: '#eee' }}>{workOrder.StockItemName}</div>
                    <input type="hidden" name="stock_id" value={stockId} />
                    <input type="hidden" name="StockLocation" value={stockLocation} />
                  </td>
                </tr>
                <tr>
                  <td style={lblStyle}>Destination Location:</td>
                  <td style={cellStyle}>
                    <div style={{ ...stbStyle, ...fieldWidth, background: '#eee' }}>{workOrder.location_name}</div>
                  </td>
                </tr>
              </>
            ) : (
              <>
                <tr>
                  <td style={lblStyle}>Item:</td>
                  <td style={cellStyle}>
                    <select
                      value={stockId}
                      onChange={(e) => handleItemChange(e.target.value)}
                      style={{ ...stbStyle, ...fieldWidthBig }}
                    >
                      <option value="">-- Select --</option>
                      {manufacturedItems.map((item) => (
                        <option key={item.stock_id} value={item.stock_id}>
                          {item.stock_id} - {item.description}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
                <tr>
                  <td style={lblStyle}>Destination Location:</td>
                  <td style={cellStyle}>
                    <select
                      value={stockLocation}
                      onChange={(e) => setStockLocation(e.target.value)}
                      style={{ ...stbStyle, ...fieldWidth }}
                    >
                      {locations.map((loc) => (
                        <option key={loc.loc_code} value={loc.loc_code}>
                          {loc.location_name}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              </>
            )}

            {woType === WO_ADVANCED ? (
              <tr>
                <td style={lblStyle}>Quantity Required:</td>
                <td style={cellStyle}>
                  <input
                    type="number"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    style={{ ...stbStyle, ...fieldWidthSmall }}
                  />
                </td>
              </tr>
            ) : (
              <tr>
                <td style={lblStyle}>Quantity:</td>
                <td style={cellStyle}>
                  <input
                    type="number"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    style={{ ...stbStyle, ...fieldWidthSmall }}
                  />
                </td>
              </tr>
            )}

            {selectedId && workOrder && workOrder.released && woType === WO_ADVANCED && (
              <tr>
                <td style={lblStyle}>Quantity Manufactured:</td>
                <td style={cellStyle}>
                  <div style={{ ...stbStyle, ...fieldWidthSmall, background: '#eee' }}>
                    {workOrder.units_issued}
                  </div>
                </td>
              </tr>
            )}

            <tr>
              <td style={lblStyle}>Date:</td>
              <td style={cellStyle}>
                <input
                  type="date"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  style={{ ...stbStyle, ...fieldWidthSmall }}
                />
              </td>
            </tr>

            {woType === WO_ADVANCED ? (
              <tr>
                <td style={lblStyle}>Date Required By:</td>
                <td style={cellStyle}>
                  <input
                    type="date"
                    value={requDate}
                    onChange={(e) => setRequDate(e.target.value)}
                    style={{ ...stbStyle, ...fieldWidthSmall }}
                  />
                </td>
              </tr>
            ) : (
              <input type="hidden" name="RequDate" value="" />
            )}

            {woType !== WO_ADVANCED && (
              <>
                <tr>
                  <td style={lblStyle}>{woType === WO_ASSEMBLY ? 'Labour Cost' : 'Labour'}:</td>
                  <td style={cellStyle}>
                    <input
                      type="number"
                      step="0.01"
                      value={labour}
                      onChange={(e) => setLabour(e.target.value)}
                      style={{ ...stbStyle, ...fieldWidthSmall }}
                    />
                  </td>
                </tr>
                <tr>
                  <td style={lblStyle}>Credit Labour Account:</td>
                  <td style={cellStyle}>
                    <select
                      value={crLabAcc}
                      onChange={(e) => setCrLabAcc(e.target.value)}
                      style={{ ...stbStyle, ...fieldWidthBig }}
                    >
                      {glAccounts.map((acc) => (
                        <option key={acc.account_code} value={acc.account_code}>
                          {acc.account_code} - {acc.account_name}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
                <tr>
                  <td style={lblStyle}>{woType === WO_ASSEMBLY ? 'Overhead Cost' : 'Costs'}:</td>
                  <td style={cellStyle}>
                    <input
                      type="number"
                      step="0.01"
                      value={costs}
                      onChange={(e) => setCosts(e.target.value)}
                      style={{ ...stbStyle, ...fieldWidthSmall }}
                    />
                  </td>
                </tr>
                <tr>
                  <td style={lblStyle}>Credit Overhead Account:</td>
                  <td style={cellStyle}>
                    <select
                      value={crAcc}
                      onChange={(e) => setCrAcc(e.target.value)}
                      style={{ ...stbStyle, ...fieldWidthBig }}
                    >
                      {glAccounts.map((acc) => (
                        <option key={acc.account_code} value={acc.account_code}>
                          {acc.account_code} - {acc.account_name}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              </>
            )}

            {selectedId && workOrder && workOrder.released && (
              <tr>
                <td style={lblStyle}>Released On:</td>
                <td style={cellStyle}>
                  <div style={{ ...stbStyle, ...fieldWidthSmall, background: '#eee' }}>
                    {workOrder.released_date}
                  </div>
                </td>
              </tr>
            )}

            <tr>
              <td style={{ ...lblStyle, verticalAlign: 'top', paddingTop: '0.4rem' }}>Memo:</td>
              <td style={cellStyle}>
                <textarea
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  rows={5}
                  style={{ ...stbStyle, width: '400px' }}
                />
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          {selectedId ? (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={handleUpdate}
                disabled={processing}
                style={{
                  padding: '0.5rem 1.5rem', background: '#007bff', color: '#fff',
                  border: 'none', borderRadius: '3px', cursor: processing ? 'default' : 'pointer',
                  opacity: processing ? 0.6 : 1,
                }}
              >
                Update
              </button>
              {workOrder && workOrder.released ? (
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={processing}
                  style={{
                    padding: '0.5rem 1.5rem', background: '#6c757d', color: '#fff',
                    border: 'none', borderRadius: '3px', cursor: processing ? 'default' : 'pointer',
                    opacity: processing ? 0.6 : 1,
                  }}
                >
                  Close This Work Order
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleDelete}
                disabled={processing}
                style={{
                  padding: '0.5rem 1.5rem', background: '#dc3545', color: '#fff',
                  border: 'none', borderRadius: '3px', cursor: processing ? 'default' : 'pointer',
                  opacity: processing ? 0.6 : 1,
                }}
              >
                Delete This Work Order
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              disabled={processing || !stockId}
              style={{
                padding: '0.5rem 2rem', background: '#007bff', color: '#fff',
                border: 'none', borderRadius: '3px', cursor: processing ? 'default' : 'pointer',
                opacity: processing ? 0.6 : 1, fontSize: '1rem',
              }}
            >
              Add Workorder
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
