"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Save, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { collection, addDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";

function NewJobForm() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [formData, setFormData] = useState({
        title: "",
        client: "",
        status: "Pending",
        description: "",
        date: new Date().toISOString().split('T')[0],
        laborHours: 0,
        laborRate: 100,
    });

    const [materials, setMaterials] = useState<{ name: string; cost: number }[]>([]);

    useEffect(() => {
        const title = searchParams.get("title");
        const description = searchParams.get("description");
        const client = searchParams.get("client");
        const laborHoursParam = searchParams.get("laborHours");
        const laborRateParam = searchParams.get("laborRate");
        const materialsParam = searchParams.get("materials");

        if (title) setFormData(prev => ({ ...prev, title }));
        if (description) setFormData(prev => ({ ...prev, description }));
        if (client) setFormData(prev => ({ ...prev, client }));
        if (laborHoursParam) setFormData(prev => ({ ...prev, laborHours: Number(laborHoursParam) }));
        if (laborRateParam) setFormData(prev => ({ ...prev, laborRate: Number(laborRateParam) }));

        if (materialsParam) {
            try {
                const parsedMaterials = JSON.parse(materialsParam);
                if (Array.isArray(parsedMaterials)) {
                    setMaterials(parsedMaterials);
                }
            } catch (e) {
                console.error("Failed to parse materials from URL", e);
            }
        }
    }, [searchParams]);

    const handleMaterialChange = (index: number, field: 'name' | 'cost', value: string | number) => {
        const newMaterials = [...materials];
        if (field === 'cost') {
            newMaterials[index].cost = Number(value);
        } else {
            newMaterials[index].name = value as string;
        }
        setMaterials(newMaterials);
    };

    const addMaterial = () => {
        setMaterials([...materials, { name: "", cost: 0 }]);
    };

    const removeMaterial = (index: number) => {
        setMaterials(materials.filter((_, i) => i !== index));
    };

    const calculateTotal = () => {
        const materialsTotal = materials.reduce((sum, item) => sum + item.cost, 0);
        const laborTotal = formData.laborHours * formData.laborRate;
        return materialsTotal + laborTotal;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (!auth.currentUser) {
                alert("You must be logged in to save a job.");
                return;
            }

            await addDoc(collection(db, "jobs"), {
                ...formData,
                materials,
                totalCost: calculateTotal(),
                userId: auth.currentUser.uid,
                createdAt: new Date(),
            });

            router.push("/dashboard/jobs");
        } catch (error) {
            console.error("Error adding document: ", error);
            alert("Error saving job. Please try again.");
        }
    };

    return (
        <div className="bg-white shadow sm:rounded-lg">
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                    <div className="sm:col-span-4">
                        <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                            Job Title
                        </label>
                        <div className="mt-1">
                            <input
                                type="text"
                                name="title"
                                id="title"
                                required
                                className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="sm:col-span-2">
                        <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                            Status
                        </label>
                        <div className="mt-1">
                            <select
                                id="status"
                                name="status"
                                className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border"
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            >
                                <option>Pending</option>
                                <option>In Progress</option>
                                <option>Completed</option>
                                <option>Cancelled</option>
                            </select>
                        </div>
                    </div>

                    <div className="sm:col-span-3">
                        <label htmlFor="client" className="block text-sm font-medium text-gray-700">
                            Client Name
                        </label>
                        <div className="mt-1">
                            <input
                                type="text"
                                name="client"
                                id="client"
                                required
                                className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border"
                                value={formData.client}
                                onChange={(e) => setFormData({ ...formData, client: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="sm:col-span-3">
                        <label htmlFor="date" className="block text-sm font-medium text-gray-700">
                            Scheduled Date
                        </label>
                        <div className="mt-1">
                            <input
                                type="date"
                                name="date"
                                id="date"
                                required
                                className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border"
                                value={formData.date}
                                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="sm:col-span-6">
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                            Description
                        </label>
                        <div className="mt-1">
                            <textarea
                                id="description"
                                name="description"
                                rows={4}
                                className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            />
                        </div>
                    </div>
                </div>

                {/* Materials Section */}
                <div className="border-t border-gray-200 pt-6">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-medium text-gray-900">Materials</h3>
                        <button
                            type="button"
                            onClick={addMaterial}
                            className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none"
                        >
                            <Plus className="h-4 w-4 mr-1" /> Add Item
                        </button>
                    </div>
                    <div className="space-y-3">
                        {materials.map((item, index) => (
                            <div key={index} className="flex items-center gap-4">
                                <input
                                    type="text"
                                    placeholder="Item Name"
                                    className="flex-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border"
                                    value={item.name}
                                    onChange={(e) => handleMaterialChange(index, 'name', e.target.value)}
                                />
                                <div className="relative w-32">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <span className="text-gray-500 sm:text-sm">$</span>
                                    </div>
                                    <input
                                        type="number"
                                        placeholder="0.00"
                                        className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-7 sm:text-sm border-gray-300 rounded-md px-3 py-2 border"
                                        value={item.cost}
                                        onChange={(e) => handleMaterialChange(index, 'cost', e.target.value)}
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => removeMaterial(index)}
                                    className="text-red-600 hover:text-red-800"
                                >
                                    <Trash2 className="h-5 w-5" />
                                </button>
                            </div>
                        ))}
                        {materials.length === 0 && (
                            <p className="text-sm text-gray-500 italic">No materials added yet.</p>
                        )}
                    </div>
                </div>

                {/* Labor Section */}
                <div className="border-t border-gray-200 pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Labor</h3>
                    <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="laborHours" className="block text-sm font-medium text-gray-700">
                                Estimated Hours
                            </label>
                            <div className="mt-1">
                                <input
                                    type="number"
                                    name="laborHours"
                                    id="laborHours"
                                    min="0"
                                    step="0.5"
                                    className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border"
                                    value={formData.laborHours}
                                    onChange={(e) => setFormData({ ...formData, laborHours: Number(e.target.value) })}
                                />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="laborRate" className="block text-sm font-medium text-gray-700">
                                Hourly Rate ($/hr)
                            </label>
                            <div className="mt-1 relative rounded-md shadow-sm">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="text-gray-500 sm:text-sm">$</span>
                                </div>
                                <input
                                    type="number"
                                    name="laborRate"
                                    id="laborRate"
                                    min="0"
                                    className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-7 sm:text-sm border-gray-300 rounded-md px-3 py-2 border"
                                    value={formData.laborRate}
                                    onChange={(e) => setFormData({ ...formData, laborRate: Number(e.target.value) })}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Total Section */}
                <div className="border-t border-gray-200 pt-6 flex justify-between items-center">
                    <span className="text-xl font-bold text-gray-900">Total Estimate</span>
                    <span className="text-2xl font-bold text-green-600">${calculateTotal().toFixed(2)}</span>
                </div>

                <div className="pt-5 border-t border-gray-200 flex justify-end">
                    <Link
                        href="/dashboard/jobs"
                        className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 mr-3"
                    >
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                        <Save className="h-5 w-5 mr-2" />
                        Save Job
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function NewJobPage() {
    return (
        <div className="max-w-3xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center">
                    <Link href="/dashboard/jobs" className="mr-4 text-gray-500 hover:text-gray-700">
                        <ArrowLeft className="h-6 w-6" />
                    </Link>
                    <h1 className="text-2xl font-bold text-gray-900">New Job</h1>
                </div>
            </div>
            <Suspense fallback={<div>Loading...</div>}>
                <NewJobForm />
            </Suspense>
        </div>
    );
}
