"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ArrowLeft, FileText, Loader2, Calendar, User, Clock, Hammer, DollarSign } from "lucide-react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

function JobDetails() {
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
            <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            </div>
        );
    }

    if (!job) {
        return <div className="text-center py-12">Job not found</div>;
    }

    return (
        <div className="max-w-4xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center">
                    <Link href="/dashboard/jobs" className="mr-4 text-gray-500 hover:text-gray-700">
                        <ArrowLeft className="h-6 w-6" />
                    </Link>
                    <h1 className="text-2xl font-bold text-gray-900">Job Details</h1>
                </div>
                <Link
                    href={`/dashboard/invoices/view?id=${job.id}`}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none"
                >
                    <FileText className="w-4 h-4 mr-2" />
                    Generate Invoice
                </Link>
            </div>

            <div className="bg-white shadow overflow-hidden sm:rounded-lg">
                <div className="px-4 py-5 sm:px-6 border-b border-gray-200 flex justify-between items-center">
                    <div>
                        <h3 className="text-lg leading-6 font-medium text-gray-900">{job.title}</h3>
                        <p className="mt-1 max-w-2xl text-sm text-gray-500">{job.description}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${job.status === 'Completed' ? 'bg-green-100 text-green-800' :
                            job.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                                'bg-yellow-100 text-yellow-800'
                        }`}>
                        {job.status}
                    </span>
                </div>

                <div className="px-4 py-5 sm:p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="flex items-start space-x-3">
                            <User className="w-5 h-5 text-gray-400 mt-0.5" />
                            <div>
                                <p className="text-sm font-medium text-gray-500">Client</p>
                                <p className="text-base text-gray-900">{job.client}</p>
                            </div>
                        </div>
                        <div className="flex items-start space-x-3">
                            <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                            <div>
                                <p className="text-sm font-medium text-gray-500">Scheduled Date</p>
                                <p className="text-base text-gray-900">{job.date}</p>
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-gray-200 pt-6">
                        <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center">
                            <Hammer className="w-4 h-4 mr-2" /> Materials
                        </h4>
                        {job.materials && job.materials.length > 0 ? (
                            <ul className="divide-y divide-gray-200 border border-gray-200 rounded-md">
                                {job.materials.map((item: any, index: number) => (
                                    <li key={index} className="px-4 py-3 flex justify-between text-sm">
                                        <span className="text-gray-700">{item.name}</span>
                                        <span className="font-medium text-gray-900">${Number(item.cost).toFixed(2)}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-gray-500 italic">No materials listed.</p>
                        )}
                    </div>

                    <div className="border-t border-gray-200 pt-6">
                        <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center">
                            <Clock className="w-4 h-4 mr-2" /> Labor
                        </h4>
                        <div className="bg-gray-50 p-4 rounded-md flex justify-between items-center text-sm">
                            <span className="text-gray-700">
                                {job.laborHours || 0} hours @ ${job.laborRate || 0}/hr
                            </span>
                            <span className="font-medium text-gray-900">
                                ${((job.laborHours || 0) * (job.laborRate || 0)).toFixed(2)}
                            </span>
                        </div>
                    </div>

                    <div className="border-t border-gray-200 pt-6 flex justify-end items-center">
                        <div className="text-right">
                            <p className="text-sm text-gray-500">Total Estimate</p>
                            <p className="text-3xl font-bold text-indigo-600">
                                ${job.totalCost ? Number(job.totalCost).toFixed(2) : '0.00'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function JobViewPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <JobDetails />
        </Suspense>
    );
}
