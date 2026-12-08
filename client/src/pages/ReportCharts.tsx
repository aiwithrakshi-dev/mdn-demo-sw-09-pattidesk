/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
type Row = Record<string, any>;
export default function ReportCharts({ trend, byBeat }: { trend: Row[]; byBeat: Row[] }) {
  return <div className="report-grid">
    <section className="panel chart-panel chart-panel--wide">
      <div className="panel-heading"><div><h2>Orders by status</h2><p>Where each order sits in the desk flow</p></div></div>
      <div className="chart-wrap">{trend.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={trend}><CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="status" stroke="var(--ink-2)" /><YAxis stroke="var(--ink-2)" allowDecimals={false} /><Tooltip /><Bar dataKey="orders" fill="var(--primary)" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer> : <p>No status data returned.</p>}</div>
    </section>
    <section className="panel chart-panel">
      <div className="panel-heading"><div><h2>Orders by source</h2><p>Voice, text and assisted orders</p></div></div>
      <div className="chart-wrap">{byBeat.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={byBeat} layout="vertical"><CartesianGrid stroke="var(--line)" horizontal={false} /><XAxis type="number" allowDecimals={false} stroke="var(--ink-2)" /><YAxis dataKey="source" type="category" width={85} stroke="var(--ink-2)" /><Tooltip /><Bar dataKey="orders" fill="var(--confirmed)" radius={[0,4,4,0]} /></BarChart></ResponsiveContainer> : <p>No source data returned.</p>}</div>
    </section>
  </div>;
}
