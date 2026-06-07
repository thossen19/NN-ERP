'use client';

import { useState, useEffect, useCallback } from 'react';

export const dynamic = 'force-dynamic'
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'react-hot-toast';
import { Edit, Trash2, RotateCcw } from 'lucide-react';

interface ComponentRow {
  id: number;
  component: string;
  description: string;
  location_name: string;
  WorkCentreDescription: string;
  workcentre_added: number;
  loc_code: string;
  quantity: number;
  units: string;
}

interface StockItem {
  stock_id: string;
  description: string;
  units: string;
}

interface WorkCentre {
  id: number;
  name: string;
  description: string;
}

interface Location {
  loc_code: string;
  location_name: string;
}

export default function BOMEditPage() {
  const { user } = useAuth();
  const [manufacturedItems, setManufacturedItems] = useState<StockItem[]>([]);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [workCentres, setWorkCentres] = useState<WorkCentre[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [parent, setParent] = useState('');
  const [components, setComponents] = useState<ComponentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editComponent, setEditComponent] = useState('');
  const [editLocCode, setEditLocCode] = useState('1');
  const [editWorkCentre, setEditWorkCentre] = useState(1);
  const [editQuantity, setEditQuantity] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchManufacturedItems();
    fetchWorkCentres();
    fetchLocations();
  }, []);

  useEffect(() => {
    if (parent) fetchComponents();
    else setComponents([]);
  }, [parent]);

  const fetchManufacturedItems = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/manufacturing/bom?manufactured=1', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setManufacturedItems(data);
        setStockItems(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchComponents = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/manufacturing/bom?parent=${parent}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setComponents(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchWorkCentres = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/manufacturing/work-centers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWorkCentres(data);
      }
    } catch (e) {
      console.error(e);
    }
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
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStockItems = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/manufacturing/bom?component_list=1&parent=${parent}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStockItems(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const resetForm = () => {
    setSelectedId(null);
    setEditComponent('');
    setEditLocCode('1');
    setEditWorkCentre(1);
    setEditQuantity('');
  };

  const handleEdit = (comp: ComponentRow) => {
    setSelectedId(comp.id);
    setEditComponent(comp.component);
    setEditLocCode(comp.loc_code);
    setEditWorkCentre(comp.workcentre_added);
    setEditQuantity(comp.quantity.toString());
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete record?')) return;
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/manufacturing/bom?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        toast.success('BOM component deleted successfully');
        fetchComponents();
        if (selectedId === id) resetForm();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to delete');
      }
    } catch (e) {
      toast.error('Failed to delete');
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editQuantity || parseFloat(editQuantity) <= 0) {
      toast.error('The quantity entered must be numeric and greater than zero.');
      return;
    }
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const body = {
        parent,
        component: editComponent,
        loc_code: editLocCode,
        workcentre_added: editWorkCentre,
        quantity: parseFloat(editQuantity),
      };

      let res;
      if (selectedId) {
        res = await fetch(`/api/manufacturing/bom?id=${selectedId}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch('/api/manufacturing/bom', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        toast.success(selectedId ? 'BOM component updated successfully' : 'BOM component added successfully');
        resetForm();
        fetchComponents();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to save');
      }
    } catch (e) {
      toast.error('Failed to save');
    } finally {
      setProcessing(false);
    }
  };

  const handleParentChange = (val: string) => {
    setParent(val);
    resetForm();
    if (val) {
      fetchStockItems();
    }
  };

  return (
    <div style={{ padding: '1rem' }}>
      <h2 style={{ marginBottom: '1.5rem' }}>Bill Of Material</h2>

      <div style={{
        border: '1px solid #ccc',
        padding: '1rem',
        marginBottom: '1.5rem',
        background: '#f9f9f9',
        maxWidth: '400px',
      }}>
        <label style={{ fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
          Select a manufacturable item:
        </label>
        <select
          value={parent}
          onChange={(e) => handleParentChange(e.target.value)}
          style={{ width: '100%', padding: '0.35rem', fontSize: '1rem' }}
        >
          <option value="">-- Select --</option>
          {manufacturedItems.map((item) => (
            <option key={item.stock_id} value={item.stock_id}>
              {item.stock_id} - {item.description}
            </option>
          ))}
        </select>
      </div>

      {parent && components.length > 0 && (
        <div style={{ overflowX: 'auto', marginBottom: '1.5rem' }}>
          <div style={{ marginBottom: '0.5rem', fontWeight: 500 }}>
            Components for <strong>{parent}</strong>:
          </div>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            border: '1px solid #ccc',
            fontSize: '0.9rem',
          }}>
            <thead>
              <tr style={{ background: '#eee' }}>
                <th style={thStyle}>Component Code</th>
                <th style={thStyle}>Description</th>
                <th style={thStyle}>Location</th>
                <th style={thStyle}>Work Centre</th>
                <th style={thStyle}>Quantity</th>
                <th style={thStyle}>Units</th>
                <th style={{ ...thStyle, width: '50px' }}></th>
                <th style={{ ...thStyle, width: '50px' }}></th>
              </tr>
            </thead>
            <tbody>
              {components.map((comp) => (
                <tr key={comp.id} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={tdStyle}>{comp.component}</td>
                  <td style={tdStyle}>{comp.description}</td>
                  <td style={tdStyle}>{comp.location_name}</td>
                  <td style={tdStyle}>{comp.WorkCentreDescription}</td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>{comp.quantity}</td>
                  <td style={tdStyle}>{comp.units}</td>
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    <button
                      onClick={() => handleEdit(comp)}
                      style={iconBtnStyle}
                      title="Edit"
                    >
                      <Edit size={16} />
                    </button>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    <button
                      onClick={() => handleDelete(comp.id)}
                      style={iconBtnStyle}
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ marginTop: '0.75rem', fontSize: '0.9rem' }}>
            <label style={{ fontWeight: 600 }}>Copy BOM from:</label>{' '}
            <select
              value=""
              onChange={(e) => {
                // Copy BOM not implemented in mock
                toast('Copy BOM feature is not available in mock mode', { icon: 'ℹ️' });
              }}
              style={{ padding: '0.25rem', fontSize: '0.9rem' }}
            >
              <option value="">-- Select --</option>
              {manufacturedItems
                .filter((item) => item.stock_id !== parent)
                .map((item) => (
                  <option key={item.stock_id} value={item.stock_id}>
                    {item.stock_id} - {item.description}
                  </option>
                ))}
            </select>
          </div>
        </div>
      )}

      {parent && (
        <div style={{
          border: '1px solid #ccc',
          padding: '1rem',
          background: '#f9f9f9',
          maxWidth: '500px',
        }}>
          <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>
            {selectedId ? 'Edit BOM Component' : 'Add BOM Component'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                {selectedId ? 'Component:' : 'Component:'}
              </label>
              {selectedId ? (
                <div style={{
                  padding: '0.35rem',
                  border: '1px solid #ccc',
                  background: '#eee',
                  fontSize: '1rem',
                }}>
                  {editComponent} - {components.find(c => c.id === selectedId)?.description}
                </div>
              ) : (
                <select
                  value={editComponent}
                  onChange={(e) => setEditComponent(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.35rem', fontSize: '1rem' }}
                >
                  <option value="">-- Select --</option>
                  {stockItems
                    .filter((item) => item.stock_id !== parent)
                    .map((item) => (
                      <option key={item.stock_id} value={item.stock_id}>
                        {item.stock_id} - {item.description}
                      </option>
                    ))}
                </select>
              )}
            </div>

            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                Work Centre:
              </label>
              <select
                value={editWorkCentre}
                onChange={(e) => setEditWorkCentre(parseInt(e.target.value))}
                style={{ width: '100%', padding: '0.35rem', fontSize: '1rem' }}
              >
                {workCentres.map((wc) => (
                  <option key={wc.id} value={wc.id}>
                    {wc.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                Location:
              </label>
              <select
                value={editLocCode}
                onChange={(e) => setEditLocCode(e.target.value)}
                style={{ width: '100%', padding: '0.35rem', fontSize: '1rem' }}
              >
                {locations.map((loc) => (
                  <option key={loc.loc_code} value={loc.loc_code}>
                    {loc.location_name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                Quantity:
              </label>
              <input
                type="number"
                step="any"
                value={editQuantity}
                onChange={(e) => setEditQuantity(e.target.value)}
                required
                style={{ width: '100%', padding: '0.35rem', fontSize: '1rem' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="submit"
                disabled={processing || (selectedId ? false : !editComponent)}
                style={{
                  padding: '0.5rem 1.5rem',
                  background: '#007bff',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: processing ? 'default' : 'pointer',
                  opacity: processing ? 0.6 : 1,
                }}
              >
                {selectedId ? 'Update' : 'Add Component'}
              </button>
              {selectedId && (
                <button
                  type="button"
                  onClick={resetForm}
                  style={{
                    padding: '0.5rem 1.5rem',
                    background: '#6c757d',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '3px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                >
                  <RotateCcw size={16} /> Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  border: '1px solid #ccc',
  padding: '0.5rem',
  textAlign: 'left',
  fontWeight: 600,
};

const tdStyle: React.CSSProperties = {
  border: '1px solid #ccc',
  padding: '0.4rem',
};

const iconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: '0.25rem',
  color: '#007bff',
};
