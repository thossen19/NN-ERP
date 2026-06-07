'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export const dynamic = 'force-dynamic'

interface WorkOrder {
  id: string;
  wo_ref: string;
  stock_id: string;
  item_name: string;
  units_reqd: number;
  units_issued: number;
  average_cost: number;
  status: string;
}

interface Requirement {
  id: number;
  item_code: string;
  item_name: string;
  quantity: number;
  unit_cost: number;
  total: number;
}

interface MfgCost {
  id: number;
  cost_type: string;
  description: string;
  amount: number;
}

interface Summary {
  material_cost: number;
  labour_cost: number;
  overhead_cost: number;
  total_cost: number;
}

const lblStyle: React.CSSProperties = {
  fontWeight: 700, fontSize: '13px', padding: '4px 8px', whiteSpace: 'nowrap', textAlign: 'right',
};

const cellStyle: React.CSSProperties = {
  padding: '4px 8px', fontSize: '13px',
};

const cellRight: React.CSSProperties = {
  padding: '4px 8px', fontSize: '13px', textAlign: 'right',
};

const headerStyle: React.CSSProperties = {
  background: '#ddd', fontWeight: 700, fontSize: '13px', padding: '6px 8px',
  textAlign: 'left', borderBottom: '2px solid #bbb',
};

const totalRow: React.CSSProperties = {
  fontWeight: 700, fontSize: '13px', padding: '6px 8px', borderTop: '2px solid #bbb',
};

export default function WorkOrderCostsPage() {
  const [loading, setLoading] = useState(true);
  const [wo, setWo] = useState<WorkOrder | null>(null);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [mfgCosts, setMfgCosts] = useState<MfgCost[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const transNo = params.get('trans_no');
    if (transNo) fetchData(transNo);
    else setLoading(false);
  }, []);

  const fetchData = async (transNo: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/manufacturing/work-order-costs?trans_no=${encodeURIComponent(transNo)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWo(data.work_order);
        setRequirements(data.requirements || []);
        setMfgCosts(data.manufacturing_costs || []);
        setSummary(data.summary);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{ padding: '20px' }}>Loading...</div>;
  if (!wo) return <div style={{ padding: '20px' }}>Work order not found</div>;

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: '18px' }}>Work Order Cost Inquiry</h2>
        <Link href="/manufacturing/outstanding-work-orders" style={{ fontSize: '13px', color: '#007bff' }}>
          Back to Outstanding Work Orders
        </Link>
      </div>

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

      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '0.5rem' }}>Material Costs</div>
      {requirements.length === 0 ? (
        <p style={{ fontSize: '13px', color: '#666', marginBottom: '1rem' }}>No components issued.</p>
      ) : (
        <table style={{ borderCollapse: 'collapse', width: '100%', marginBottom: '1rem' }}>
          <thead>
            <tr>
              <th style={headerStyle}>Item Code</th>
              <th style={headerStyle}>Description</th>
              <th style={{ ...headerStyle, textAlign: 'right' }}>Quantity</th>
              <th style={{ ...headerStyle, textAlign: 'right' }}>Unit Cost</th>
              <th style={{ ...headerStyle, textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {requirements.map((r, idx) => (
              <tr key={r.id} style={{ background: idx % 2 === 0 ? '#fff' : '#f8f8f8' }}>
                <td style={cellStyle}>
                  <Link href={`/inventory/items/${r.item_code}`} style={{ color: '#007bff' }}>
                    {r.item_code}
                  </Link>
                </td>
                <td style={cellStyle}>{r.item_name}</td>
                <td style={cellRight}>{r.quantity}</td>
                <td style={cellRight}>${r.unit_cost.toFixed(4)}</td>
                <td style={cellRight}>${r.total.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '0.5rem' }}>Manufacturing Costs</div>
      {mfgCosts.length === 0 ? (
        <p style={{ fontSize: '13px', color: '#666', marginBottom: '1rem' }}>No additional costs recorded.</p>
      ) : (
        <table style={{ borderCollapse: 'collapse', width: '100%', marginBottom: '1rem' }}>
          <thead>
            <tr>
              <th style={headerStyle}>Type</th>
              <th style={headerStyle}>Description</th>
              <th style={{ ...headerStyle, textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {mfgCosts.map((c, idx) => (
              <tr key={c.id} style={{ background: idx % 2 === 0 ? '#fff' : '#f8f8f8' }}>
                <td style={cellStyle}>{c.cost_type}</td>
                <td style={cellStyle}>{c.description}</td>
                <td style={cellRight}>${c.amount.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {summary && (
        <div style={{ maxWidth: '400px', marginLeft: 'auto', marginTop: '1rem' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <tbody>
              <tr>
                <td style={lblStyle}>Material Cost:</td>
                <td style={cellRight}>${summary.material_cost.toFixed(2)}</td>
              </tr>
              <tr>
                <td style={lblStyle}>Labour Cost:</td>
                <td style={cellRight}>${summary.labour_cost.toFixed(2)}</td>
              </tr>
              <tr>
                <td style={lblStyle}>Overhead Cost:</td>
                <td style={cellRight}>${summary.overhead_cost.toFixed(2)}</td>
              </tr>
              <tr>
                <td style={{ ...lblStyle, borderTop: '2px solid #333' }}>Total Cost:</td>
                <td style={{ ...cellRight, borderTop: '2px solid #333', fontWeight: 700 }}>
                  ${summary.total_cost.toFixed(2)}
                </td>
              </tr>
              <tr>
                <td style={lblStyle}>Unit Cost:</td>
                <td style={cellRight}>
                  ${wo.units_issued > 0 ? (summary.total_cost / wo.units_issued).toFixed(4) : '0.0000'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
