"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Printer, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

function InvoiceDetails() {
    const searchParams = useSearchParams();
    const id = searchParams.get("id");
    const [job, setJob] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchJob = async () => {
            if (!id) return;
            try {
                const docRef = doc(db, "jobs", id);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    setJob({ id: docSnap.id, ...docSnap.data() });
                } else {
                    console.log("No such document!");
                }
            } catch (error) {
                console.error("Error getting document:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchJob();
    }, [id]);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            </div>
        );
    }

    if (!job) {
        return <div className="text-center py-12">Invoice not found</div>;
    }

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="max-w-4xl mx-auto bg-white min-h-screen p-8" id="invoice">
            {/* No-print controls */}
            <div className="print:hidden mb-8 flex justify-between items-center">
                <Link href={`/dashboard/jobs/view?id=${id}`} className="text-gray-500 hover:text-gray-700 flex items-center">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back to Job
                </Link>
                <button
                    onClick={handlePrint}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none"
                >
                    <Printer className="w-4 h-4 mr-2" />
                    Print Invoice
                </button>
            </div>

            {/* Invoice Header */}
            <div className="border-b border-gray-200 pb-8 mb-8">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-4xl font-bold text-gray-900">INVOICE</h1>
                        <p className="text-gray-500 mt-2">#{job.id.slice(0, 8).toUpperCase()}</p>
                    </div>
                    <div className="text-right">
                        <h2 className="text-xl font-bold text-gray-900">Plumber SaaS</h2>
                        <p className="text-gray-500">123 Plumber Street</p>
                        <p className="text-gray-500">Cityville, ST 12345</p>
                        <p className="text-gray-500">contact@plumbersaas.com</p>
                    </div>
                </div>
            </div>

            {/* Bill To & Dates */}
            <div className="flex justify-between mb-12">
                <div>
                    <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Bill To</h3>
                    <p className="text-lg font-bold text-gray-900">{job.client}</p>
                    {/* Placeholder address if we had it */}
                    <p className="text-gray-500">Client Address</p>
                </div>
                <div className="text-right">
                    <div className="mb-4">
                        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Invoice Date</h3>
                        <p className="text-lg font-bold text-gray-900">{new Date().toLocaleDateString()}</p>
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Due Date</h3>
                        <p className="text-lg font-bold text-gray-900">{new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}</p>
                    </div>
                </div>
            </div>

            {/* Line Items */}
            <table className="w-full mb-12">
                <thead>
                    <tr className="border-b border-gray-200">
                        <th className="text-left py-3 text-sm font-medium text-gray-500 uppercase tracking-wider">Description</th>
                        <th className="text-right py-3 text-sm font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                    {/* Labor */}
                    <tr>
                        <td className="py-4 text-gray-900">
                            <p className="font-medium">Labor Services</p>
                            <p className="text-sm text-gray-500">{job.laborHours} hours @ ${job.laborRate}/hr</p>
                        </td>
                        <td className="py-4 text-right text-gray-900 font-medium">
                            ${((job.laborHours || 0) * (job.laborRate || 0)).toFixed(2)}
                        </td>
                    </tr>

                    {/* Materials */}
                    {job.materials && job.materials.map((item: any, index: number) => (
                        <tr key={index}>
                            <td className="py-4 text-gray-900">
                                <p className="font-medium">{item.name}</p>
                                <p className="text-sm text-gray-500">Material</p>
                            </td>
                            <td className="py-4 text-right text-gray-900 font-medium">
                                ${Number(item.cost).toFixed(2)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Totals */}
            <div className="flex justify-end">
                <div className="w-64 space-y-3">
                    <div className="flex justify-between text-gray-500">
                        <span>Subtotal</span>
                        <span>${job.totalCost ? Number(job.totalCost).toFixed(2) : '0.00'}</span>
                    </div>
                    <div className="flex justify-between text-gray-500">
                        <span>Tax (0%)</span>
                        <span>$0.00</span>
                    </div>
                    <div className="flex justify-between text-xl font-bold text-gray-900 border-t border-gray-200 pt-3">
                        <span>Total</span>
                        <span>${job.totalCost ? Number(job.totalCost).toFixed(2) : '0.00'}</span>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-16 border-t border-gray-200 pt-8 text-center text-gray-500 text-sm">
                <p>Thank you for your business!</p>
            </div>
        </div>
    );
}

export default function InvoiceViewPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <InvoiceDetails />
        </Suspense>
    );
}
