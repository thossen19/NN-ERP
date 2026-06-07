'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export const dynamic = 'force-dynamic'
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'react-hot-toast';

interface WorkOrder {
  id: string;
  wo_ref: string;
  stock_id: string;
  item_name: string;
  type: string;
  loc_code: string;
  location_name: string;
  units_reqd: number;
  units_issued: number;
  date_: string;
  required_by: string;
  status: string;
  released: boolean;
  closed: boolean;
  memo_: string;
}

interface Component {
  item_id: string;
  item_code: string;
  component_name: string;
  qty_per_unit: number;
  total_required: number;
  issued_qty: number;
  current_stock: number;
  inventory_account: string;
  assembly_account: string;
}

interface Location {
  id: string;
  name: string;
}

interface GlAccount {
  account_code: string;
  account_name: string;
}

const lblStyle: React.CSSProperties = {
  fontWeight: 700, fontSize: '13px', padding: '4px 8px', whiteSpace: 'nowrap', textAlign: 'right',
};

const cellStyle: React.CSSProperties = {
  padding: '4px 8px', fontSize: '13px',
};

const stbStyle: React.CSSProperties = {
  border: '1px solid #ccc', padding: '4px', fontSize: '13px', borderRadius: '2px',
};

const headerStyle: React.CSSProperties = {
  background: '#ddd', fontWeight: 700, fontSize: '13px', padding: '6px 8px', textAlign: 'left', borderBottom: '2px solid #bbb',
};

export default function WorkOrderIssuePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [wo, setWo] = useState<WorkOrder | null>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [glAccounts, setGlAccounts] = useState<GlAccount[]>([]);

  const [issueQtys, setIssueQtys] = useState<Record<string, string>>({});
  const [compLocations, setCompLocations] = useState<Record<string, string>>({});

  const [labourCost, setLabourCost] = useState('');
  const [crLabAcc, setCrLabAcc] = useState('6000');
  const [overheadCost, setOverheadCost] = useState('');
  const [crOvhAcc, setCrOvhAcc] = useState('6200');

  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const transNo = params.get('trans_no');
    if (transNo) fetchData(transNo);
    else setLoading(false);
  }, []);

  const fetchData = async (transNo: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/manufacturing/work-order-release?trans_no=${encodeURIComponent(transNo)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWo(data.work_order);
        setComponents(data.components);
        setLocations(data.locations || []);
        setGlAccounts([
          { account_code: '1060', account_name: 'Bank - Operating Account' },
          { account_code: '1200', account_name: 'Accounts Receivable' },
          { account_code: '1500', account_name: 'Inventory' },
          { account_code: '1510', account_name: 'Work In Progress' },
          { account_code: '2000', account_name: 'Accounts Payable' },
          { account_code: '4000', account_name: 'Sales Revenue' },
          { account_code: '5000', account_name: 'Cost of Goods Sold' },
          { account_code: '6000', account_name: 'Labour Cost' },
          { account_code: '6200', account_name: 'Overhead Cost' },
        ]);
        const initQtys: Record<string, string> = {};
        const initLocs: Record<string, string> = {};
        data.components.forEach((c: Component) => {
          initQtys[c.item_code] = '';
          initLocs[c.item_code] = data.work_order.loc_code || (data.locations?.[0]?.id || '');
        });
        setIssueQtys(initQtys);
        setCompLocations(initLocs);
      } else {
        toast.error('Failed to load work order');
      }
    } catch (e) {
      toast.error('Failed to load work order');
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async () => {
    if (!wo) return;

    const comps = components
      .filter((c) => issueQtys[c.item_code] && parseFloat(issueQtys[c.item_code]) > 0)
      .map((c) => ({
        item_code: c.item_code,
        quantity_to_issue: parseFloat(issueQtys[c.item_code]),
        location_id: compLocations[c.item_code] || wo.loc_code,
      }));

    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams(window.location.search);
      const transNo = params.get('trans_no');
      const res = await fetch('/api/manufacturing/work-order-release', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trans_no: transNo,
          components: comps,
          additional_labour: labourCost || '0',
          additional_overhead: overheadCost || '0',
          cr_lab_acc: crLabAcc,
          cr_ovh_acc: crOvhAcc,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSuccessMsg(data.message);
        toast.success(data.message);
        if (transNo) fetchData(transNo);
        setLabourCost('');
        setOverheadCost('');
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to issue components');
      }
    } catch (e) {
      toast.error('Failed to issue components');
    } finally {
      setProcessing(false);
    }
  };

  const displayDate = (d: string) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-GB') : '';

  if (loading) return <div style={{ padding: '20px' }}>Loading...</div>;
  if (!wo) return <div style={{ padding: '20px' }}>Work order not found</div>;

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: '18px' }}>Issue Items to Work Order</h2>
        <Link href="/manufacturing/outstanding-work-orders" style={{ fontSize: '13px', color: '#007bff' }}>
          Back to Outstanding Work Orders
        </Link>
      </div>

      {successMsg && (
        <div style={{
          background: '#d4edda', color: '#155724', padding: '10px 16px', borderRadius: '3px',
          marginBottom: '1rem', fontSize: '13px', border: '1px solid #c3e6cb',
        }}>
          {successMsg}
        </div>
      )}

      <table style={{ borderCollapse: 'collapse', marginBottom: '1rem' }}>
        <tbody>
          <tr>
            <td style={lblStyle}>Work Order#:</td>
            <td style={{ ...cellStyle, fontWeight: 700 }}>{wo.wo_ref}</td>
            <td style={lblStyle}>Location:</td>
            <td style={cellStyle}>{wo.location_name}</td>
          </tr>
          <tr>
            <td style={lblStyle}>Reference:</td>
            <td style={cellStyle}>{wo.type}</td>
            <td style={lblStyle}>Date:</td>
            <td style={cellStyle}>{displayDate(wo.date_)}</td>
          </tr>
          <tr>
            <td style={lblStyle}>Type:</td>
            <td style={cellStyle}>{wo.type === '0' ? 'Advanced' : wo.type === '1' ? 'Assembly' : wo.type === '2' ? 'Unassembly' : wo.type}</td>
            <td style={lblStyle}>Required By:</td>
            <td style={cellStyle}>{displayDate(wo.required_by)}</td>
          </tr>
          <tr>
            <td style={lblStyle}>Item:</td>
            <td style={cellStyle}>
              <Link href={`/inventory/items/${wo.stock_id}`} style={{ color: '#007bff' }}>
                {wo.item_name || wo.stock_id}
              </Link>
            </td>
            <td style={lblStyle}>Quantity:</td>
            <td style={cellStyle}>{wo.units_reqd}</td>
          </tr>
          <tr>
            <td></td>
            <td></td>
            <td style={lblStyle}>Units Issued:</td>
            <td style={cellStyle}>{wo.units_issued}</td>
          </tr>
        </tbody>
      </table>

      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '0.5rem' }}>Components</div>
      {components.length === 0 ? (
        <p style={{ fontSize: '13px', color: '#666' }}>No components found in BOM for this item.</p>
      ) : (
        <table style={{ borderCollapse: 'collapse', width: '100%', marginBottom: '1rem' }}>
          <thead>
            <tr>
              <th style={headerStyle}>Item Code</th>
              <th style={headerStyle}>Description</th>
              <th style={{ ...headerStyle, textAlign: 'right' }}>Qty per Unit</th>
              <th style={{ ...headerStyle, textAlign: 'right' }}>Total Required</th>
              <th style={{ ...headerStyle, textAlign: 'right' }}>Already Issued</th>
              <th style={{ ...headerStyle, textAlign: 'right' }}>On Hand</th>
              <th style={{ ...headerStyle, textAlign: 'right' }}>Quantity Now to Issue</th>
              <th style={headerStyle}>Location</th>
            </tr>
          </thead>
          <tbody>
            {components.map((comp, idx) => (
              <tr key={comp.item_code} style={{ background: idx % 2 === 0 ? '#fff' : '#f8f8f8' }}>
                <td style={cellStyle}>
                  <Link href={`/inventory/items/${comp.item_code}`} style={{ color: '#007bff' }}>
                    {comp.item_code}
                  </Link>
                </td>
                <td style={cellStyle}>{comp.component_name}</td>
                <td style={{ ...cellStyle, textAlign: 'right' }}>{comp.qty_per_unit}</td>
                <td style={{ ...cellStyle, textAlign: 'right' }}>{comp.total_required}</td>
                <td style={{ ...cellStyle, textAlign: 'right' }}>{comp.issued_qty}</td>
                <td style={{
                  ...cellStyle, textAlign: 'right',
                  color: comp.current_stock < comp.total_required - comp.issued_qty ? '#c00' : undefined,
                  fontWeight: comp.current_stock < comp.total_required - comp.issued_qty ? 700 : undefined,
                }}>
                  {comp.current_stock}
                </td>
                <td style={{ ...cellStyle, textAlign: 'right' }}>
                  <input
                    type="number"
                    step="0.0001"
                    min="0"
                    value={issueQtys[comp.item_code] || ''}
                    onChange={(e) => setIssueQtys(prev => ({ ...prev, [comp.item_code]: e.target.value }))}
                    style={{ ...stbStyle, width: '90px', textAlign: 'right' }}
                  />
                </td>
                <td style={cellStyle}>
                  <select
                    value={compLocations[comp.item_code] || ''}
                    onChange={(e) => setCompLocations(prev => ({ ...prev, [comp.item_code]: e.target.value }))}
                    style={{ ...stbStyle, width: '160px' }}
                  >
                    <option value="">-- Select --</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.name}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '0.5rem' }}>Additional Costs</div>
      <table style={{ borderCollapse: 'collapse', marginBottom: '1rem' }}>
        <tbody>
          <tr>
            <td style={lblStyle}>Additional Labour Cost:</td>
            <td style={cellStyle}>
              <input
                type="number"
                step="0.01"
                min="0"
                value={labourCost}
                onChange={(e) => setLabourCost(e.target.value)}
                style={{ ...stbStyle, width: '120px' }}
              />
            </td>
            <td style={lblStyle}>Credit Labour Account:</td>
            <td style={cellStyle}>
              <select
                value={crLabAcc}
                onChange={(e) => setCrLabAcc(e.target.value)}
                style={{ ...stbStyle, width: '260px' }}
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
            <td style={lblStyle}>Additional Overhead Cost:</td>
            <td style={cellStyle}>
              <input
                type="number"
                step="0.01"
                min="0"
                value={overheadCost}
                onChange={(e) => setOverheadCost(e.target.value)}
                style={{ ...stbStyle, width: '120px' }}
              />
            </td>
            <td style={lblStyle}>Credit Overhead Account:</td>
            <td style={cellStyle}>
              <select
                value={crOvhAcc}
                onChange={(e) => setCrOvhAcc(e.target.value)}
                style={{ ...stbStyle, width: '260px' }}
              >
                {glAccounts.map((acc) => (
                  <option key={acc.account_code} value={acc.account_code}>
                    {acc.account_code} - {acc.account_name}
                  </option>
                ))}
              </select>
            </td>
          </tr>
        </tbody>
      </table>

      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
        <button
          type="button"
          onClick={handleProcess}
          disabled={processing}
          style={{
            padding: '0.5rem 2rem', background: '#28a745', color: '#fff',
            border: 'none', borderRadius: '3px', cursor: processing ? 'default' : 'pointer',
            opacity: processing ? 0.6 : 1, fontSize: '1rem',
          }}
        >
          {processing ? 'Processing...' : 'Process'}
        </button>
        <Link
          href="/manufacturing/outstanding-work-orders"
          style={{
            padding: '0.5rem 2rem', background: '#6c757d', color: '#fff',
            borderRadius: '3px', fontSize: '1rem', textDecoration: 'none', display: 'inline-block',
          }}
        >
          Close
        </Link>
      </div>
    </div>
  );
}
