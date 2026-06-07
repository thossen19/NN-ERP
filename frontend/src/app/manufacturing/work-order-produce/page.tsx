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
  units_reqd: number;
  units_issued: number;
  inventory_account: string;
  assembly_account: string;
  average_cost: number;
  status: string;
  closed: boolean;
  date_: string;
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

export default function WorkOrderProducePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [wo, setWo] = useState<WorkOrder | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [glAccounts, setGlAccounts] = useState<GlAccount[]>([]);

  const [locationId, setLocationId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [dateStr, setDateStr] = useState(new Date().toISOString().split('T')[0]);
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
      const res = await fetch(`/api/manufacturing/work-order-produce?trans_no=${encodeURIComponent(transNo)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWo(data.work_order);
        setLocations(data.locations || []);
        setGlAccounts(data.gl_accounts || []);
        if (data.locations?.length > 0) setLocationId(data.locations[0].id);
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
    if (!quantity || parseFloat(quantity) <= 0) {
      toast.error('Quantity must be greater than zero');
      return;
    }
    if (!dateStr) {
      toast.error('Date is required');
      return;
    }

    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams(window.location.search);
      const transNo = params.get('trans_no');
      const res = await fetch('/api/manufacturing/work-order-produce', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trans_no: transNo,
          quantity,
          location_id: locationId,
          date_: dateStr,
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
        setQuantity('');
        setLabourCost('');
        setOverheadCost('');
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to process');
      }
    } catch (e) {
      toast.error('Failed to process');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div style={{ padding: '20px' }}>Loading...</div>;
  if (!wo) return <div style={{ padding: '20px' }}>Work order not found</div>;

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: '18px' }}>Add Finished Item (Produced/Unassembled) From Work Order</h2>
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
            <td style={lblStyle}>Quantity Ordered:</td>
            <td style={cellStyle}>{wo.units_reqd}</td>
          </tr>
          <tr>
            <td style={lblStyle}>Item:</td>
            <td style={cellStyle}>
              <Link href={`/inventory/items/${wo.stock_id}`} style={{ color: '#007bff' }}>
                {wo.item_name}
              </Link>
            </td>
            <td style={lblStyle}>Quantity Produced:</td>
            <td style={cellStyle}>{wo.units_issued}</td>
          </tr>
        </tbody>
      </table>

      <table style={{ borderCollapse: 'collapse', marginBottom: '1rem' }}>
        <tbody>
          <tr>
            <td style={lblStyle}>Location:</td>
            <td style={cellStyle}>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                style={{ ...stbStyle, width: '260px' }}
              >
                <option value="">-- Select --</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>{loc.name}</option>
                ))}
              </select>
            </td>
          </tr>
          <tr>
            <td style={lblStyle}>Quantity Produced:</td>
            <td style={cellStyle}>
              <input
                type="number"
                step="0.0001"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                style={{ ...stbStyle, width: '120px' }}
              />
            </td>
          </tr>
          <tr>
            <td style={lblStyle}>Date:</td>
            <td style={cellStyle}>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                style={{ ...stbStyle, width: '160px' }}
              />
            </td>
          </tr>
        </tbody>
      </table>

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
