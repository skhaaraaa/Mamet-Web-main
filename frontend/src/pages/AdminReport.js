// src/pages/AdminReport.jsx
import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const COLORS = ['#8884d8','#82ca9d','#ffc658','#ff7f50','#8dd1e1','#a4de6c','#d0ed57'];

function formatRupiah(val){
  return typeof val === 'number' ? val.toLocaleString('id-ID', { style: 'currency', currency: 'IDR' }) : val;
}

export default function AdminReport(){
  const [month, setMonth] = useState(String(new Date().getMonth()+1).padStart(2,'0'));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [menuFilter, setMenuFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState([]);
  const [detail, setDetail] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [meta, setMeta] = useState({ totalRows:0, page:1, perPage:50 });

  const apiBase = process.env.REACT_APP_API_BASE || 'http://localhost:4000';

  async function fetchData(page=1, perPage=50){
    setLoading(true);
    try {
      const params = {
        month, year, menu: menuFilter, payment: paymentFilter, status: statusFilter,
        from, to, page, perPage, q
      };
      const resp = await axios.get(`${apiBase}/api/reports`, { params });
      setSummary(resp.data.summary || []);
      setDetail(resp.data.detail || []);
      setTopProducts(resp.data.topProducts || []);
      setMeta(resp.data.meta || {});
    } catch(err){
      console.error(err);
      alert('Gagal mengambil data. Cek console.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(()=>{ fetchData(1, meta.perPage || 50); /* eslint-disable-next-line */ }, [month, year]);

  // totals
  const totals = useMemo(()=>{
    const totalRevenue = summary.reduce((s,it)=>s + (it.total||0), 0);
    const totalTx = summary.reduce((s,it)=>s + (it.transactions||0), 0);
    return { totalRevenue, totalTx };
  }, [summary]);

  // export CSV/Excel
  function exportCSV(){
    if(!detail.length){ alert('Tidak ada data untuk diexport'); return; }
    const ws = XLSX.utils.json_to_sheet(detail);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Detail');
    const buf = XLSX.write(wb, { bookType:'xlsx', type:'array' });
    saveAs(new Blob([buf], { type: 'application/octet-stream' }), `laporan-${year}-${month}.xlsx`);
  }

  function exportCSVsimple(){
    if(!detail.length){ alert('No data'); return; }
    const rows = [Object.keys(detail[0]).join(',')];
    for(const r of detail) rows.push(Object.values(r).map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','));
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `laporan-${year}-${month}.csv`);
  }

  async function exportPDF(){
    const el = document.getElementById('report-root');
    if(!el){ alert('elemen tidak ditemukan'); return; }
    const canvas = await html2canvas(el, { scale:2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p','mm','a4');
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`laporan-${year}-${month}.pdf`);
  }

  function printReport(){
    window.print();
  }

  // helper for chart data (line & bar)
  const chartData = summary.map(s => ({ date: s.date, total: s.total, tx: s.transactions }));

  // product pie top 5
  const pieData = topProducts.slice(0,5).map((p,i)=>({ name: p.menu, value: p.qty }));

  return (
    <div className="p-6" id="report-root">
      <h1 className="text-2xl font-bold mb-4">Laporan - Penjualan</h1>

      <div className="bg-white p-4 rounded shadow mb-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-sm text-gray-600">Bulan</label>
            <select value={month} onChange={e=>setMonth(e.target.value)} className="border px-2 py-1 rounded">
              {Array.from({length:12}).map((_,i)=>(
                <option key={i} value={String(i+1).padStart(2,'0')}>{new Date(0,i).toLocaleString('id-ID',{month:'long'})}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-600">Tahun</label>
            <select value={year} onChange={e=>setYear(e.target.value)} className="border px-2 py-1 rounded">
              {Array.from({length:5}).map((_,i)=> {
                const y = new Date().getFullYear() - i;
                return <option key={y} value={y}>{y}</option>;
              })}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-600">Dari</label>
            <input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="border px-2 py-1 rounded"/>
          </div>
          <div>
            <label className="block text-sm text-gray-600">Sampai</label>
            <input type="date" value={to} onChange={e=>setTo(e.target.value)} className="border px-2 py-1 rounded"/>
          </div>

          <div>
            <label className="block text-sm text-gray-600">Menu</label>
            <select value={menuFilter} onChange={e=>setMenuFilter(e.target.value)} className="border px-2 py-1 rounded">
              <option value="">Semua</option>
              {['Semua', 'makanan', 'minuman'].map(m=>(
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-600">Status</label>
            <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="border px-2 py-1 rounded">
              <option value="">Semua</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="cancel">Cancel</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-600">Cari</label>
            <input placeholder="menu/pembayaran" value={q} onChange={e=>setQ(e.target.value)} className="border px-2 py-1 rounded"/>
          </div>

          <div className="ml-auto flex gap-2">
            <button onClick={()=>fetchData(1, meta.perPage||50)} className="bg-blue-600 text-white px-3 py-1 rounded">Refresh</button>
            <button onClick={()=>exportCSV()} className="bg-green-600 text-white px-3 py-1 rounded">Export Excel</button>
            <button onClick={()=>exportCSVsimple()} className="bg-indigo-600 text-white px-3 py-1 rounded">Export CSV</button>
            <button onClick={exportPDF} className="bg-gray-800 text-white px-3 py-1 rounded">Export PDF</button>
            <button onClick={printReport} className="bg-yellow-500 text-black px-3 py-1 rounded">Print</button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <div className="col-span-2 bg-white p-4 rounded shadow">
          <h3 className="font-semibold mb-2">Grafik Pendapatan (Harian)</h3>
          <div style={{ height: 620 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(d)=>d.slice(8,10)} />
                <YAxis />
                <Tooltip formatter={(v)=>formatRupiah(v)} />
                <Line type="monotone" dataKey="total" stroke="#8884d8" strokeWidth={2} dot={false}/>
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4">
            <h3 className="font-semibold mb-2">Grafik Jumlah Pesanan (Harian)</h3>
            <div style={{ height: 420 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(d)=>d.slice(8,10)} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="tx" fill="#82ca9d" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded shadow">
          <h3 className="font-semibold mb-2">Top Produk</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={80} label>
                  {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4">
            <div className="text-lg font-bold">{formatRupiah(totals.totalRevenue)}</div>
            <div className="text-sm text-gray-600">Total Transaksi: {totals.totalTx}</div>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Detail Transaksi</h3>
        {loading ? <div>Loading...</div> : (
          <div className="overflow-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs">Tanggal</th>
                  <th className="px-3 py-2 text-left text-xs">Menu</th>
                  <th className="px-3 py-2 text-right text-xs">Qty</th>
                  <th className="px-3 py-2 text-right text-xs">Harga</th>
                  <th className="px-3 py-2 text-right text-xs">Total</th>
                  <th className="px-3 py-2 text-xs">Pembayaran</th>
                  <th className="px-3 py-2 text-xs">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {detail.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-3 py-2 text-sm">{r.date}</td>
                    <td className="px-3 py-2 text-sm">{r.menu}</td>
                    <td className="px-3 py-2 text-sm text-right">{r.qty}</td>
                    <td className="px-3 py-2 text-sm text-right">{formatRupiah(r.price)}</td>
                    <td className="px-3 py-2 text-sm text-right">{formatRupiah(r.total)}</td>
                    <td className="px-3 py-2 text-sm">{r.payment}</td>
                    <td className="px-3 py-2 text-sm">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-3 flex justify-between items-center">
          <div className="text-sm text-gray-600">Total rows: {meta.totalRows}</div>
          <div className="flex gap-2">
            <button onClick={()=>fetchData(Math.max(1,(meta.page||1)-1), meta.perPage)} className="px-3 py-1 border rounded">Prev</button>
            <div className="px-3 py-1 border rounded">Page {meta.page}</div>
            <button onClick={()=>fetchData((meta.page||1)+1, meta.perPage)} className="px-3 py-1 border rounded">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
