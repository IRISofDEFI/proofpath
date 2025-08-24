import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { toast } from 'react-toastify';

const DailyTask = () => {
    const { currentUser, userProfile } = useAuth();
    const [selectedFile, setSelectedFile] = useState(null);
    const [proofLink, setProofLink] = useState('');
    const [proofType, setProofType] = useState('file');
    const [loading, setLoading] = useState(false);
    const [todayProof, setTodayProof] = useState(null);
    const [today] = useState(new Date().toISOString().split('T')[0]);

    // Load today's proof if it exists
    useEffect(() => {
        const loadTodayProof = async () => {
            if (!currentUser) return;

            try {
                const proofDoc = await getDoc(doc(db, 'dailyProofs', `${currentUser.uid}_${today}`));
                if (proofDoc.exists()) {
                    setTodayProof(proofDoc.data());
                }
            } catch (error) {
                console.error('Error loading today\'s proof:', error);
            }
        };

        loadTodayProof();
    }, [currentUser, today]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Validate file type
            const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!validTypes.includes(file.type)) {
                toast.error('Please select a valid image file (JPEG, PNG, GIF, WebP)');
                return;
            }

            // Validate file size (5MB limit)
            if (file.size > 5 * 1024 * 1024) {
                toast.error('File size must be less than 5MB');
                return;
            }

            setSelectedFile(file);
        }
    };

    const handleLinkChange = (e) => {
        setProofLink(e.target.value);
    };

    const handleProofTypeChange = (e) => {
        setProofType(e.target.value);
        setSelectedFile(null);
        setProofLink('');
    };

    const uploadFile = async (file) => {
        const fileName = `${currentUser.uid}_${today}_${Date.now()}`;
        const storageRef = ref(storage, `daily-proofs/${fileName}`);
        const snapshot = await uploadBytes(storageRef, file);
        return await getDownloadURL(snapshot.ref);
    };

    const submitProof = async () => {
        if (!currentUser) return;

        setLoading(true);
        try {
            let proofUrl = '';
            let proofData = {};

            if (proofType === 'file') {
                if (!selectedFile) {
                    toast.error('Please select a file to upload');
                    setLoading(false);
                    return;
                }
                proofUrl = await uploadFile(selectedFile);
                proofData = {
                    type: 'file',
                    fileName: selectedFile.name,
                    fileSize: selectedFile.size,
                    url: proofUrl
                };
            } else {
                if (!proofLink.trim()) {
                    toast.error('Please enter a valid link');
                    setLoading(false);
                    return;
                }
                proofData = {
                    type: 'link',
                    url: proofLink.trim()
                };
            }

            // Save to Firestore
            const proofDoc = {
                userId: currentUser.uid,
                date: today,
                timestamp: new Date(),
                proof: proofData,
                status: 'completed'
            };

            await setDoc(doc(db, 'dailyProofs', `${currentUser.uid}_${today}`), proofDoc);

            setTodayProof(proofDoc);
            setSelectedFile(null);
            setProofLink('');

            toast.success('Daily proof submitted successfully! ✅');
        } catch (error) {
            console.error('Error submitting proof:', error);
            toast.error('Error submitting proof: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const renderTodayStatus = () => {
        if (todayProof) {
            return (
                <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                    <div className="flex items-center mb-4">
                        <span className="text-green-600 text-2xl mr-3">✅</span>
                        <div>
                            <h3 className="text-lg font-semibold text-green-900">Today's Proof Submitted!</h3>
                            <p className="text-green-700">Great job completing today's task!</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-md p-4">
                        <h4 className="font-medium text-gray-900 mb-2">Proof Details:</h4>
                        <div className="text-sm text-gray-600">
                            <p><strong>Type:</strong> {todayProof.proof.type === 'file' ? 'File Upload' : 'Link'}</p>
                            <p><strong>Submitted:</strong> {new Date(todayProof.timestamp.toDate()).toLocaleString()}</p>
                            {todayProof.proof.type === 'file' && (
                                <p><strong>File:</strong> {todayProof.proof.fileName}</p>
                            )}
                            {todayProof.proof.type === 'link' && (
                                <p><strong>Link:</strong> <a href={todayProof.proof.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{todayProof.proof.url}</a></p>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                <div className="flex items-center mb-4">
                    <span className="text-yellow-600 text-2xl mr-3">⚠️</span>
                    <div>
                        <h3 className="text-lg font-semibold text-yellow-900">Today's Task Pending</h3>
                        <p className="text-yellow-700">Don't forget to submit your daily proof!</p>
                    </div>
                </div>
            </div>
        );
    };

    const renderProofForm = () => {
        if (todayProof) {
            return (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-blue-800 text-center">
                        You've already submitted today's proof. Come back tomorrow for the next task! 🎉
                    </p>
                </div>
            );
        }

        return (
            <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Submit Today's Proof</h3>

                <div className="space-y-4">
                    {/* Proof Type Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Proof Type
                        </label>
                        <div className="flex space-x-4">
                            <label className="flex items-center">
                                <input
                                    type="radio"
                                    value="file"
                                    checked={proofType === 'file'}
                                    onChange={handleProofTypeChange}
                                    className="mr-2"
                                />
                                <span>Upload File</span>
                            </label>
                            <label className="flex items-center">
                                <input
                                    type="radio"
                                    value="link"
                                    checked={proofType === 'link'}
                                    onChange={handleProofTypeChange}
                                    className="mr-2"
                                />
                                <span>Share Link</span>
                            </label>
                        </div>
                    </div>

                    {/* File Upload */}
                    {proofType === 'file' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Upload Proof (Image)
                            </label>
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    id="file-upload"
                                />
                                <label htmlFor="file-upload" className="cursor-pointer">
                                    <div className="text-gray-600">
                                        <span className="text-2xl mb-2 block">📷</span>
                                        <p className="text-sm">
                                            {selectedFile ? selectedFile.name : 'Click to upload or drag and drop'}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            PNG, JPG, GIF, WebP up to 5MB
                                        </p>
                                    </div>
                                </label>
                            </div>
                            {selectedFile && (
                                <div className="mt-2 text-sm text-gray-600">
                                    Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                                </div>
                            )}
                        </div>
                    )}

                    {/* Link Input */}
                    {proofType === 'link' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Proof Link
                            </label>
                            <input
                                type="url"
                                value={proofLink}
                                onChange={handleLinkChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="https://example.com/proof"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Share a link to your proof (e.g., social media post, document, etc.)
                            </p>
                        </div>
                    )}

                    {/* Submit Button */}
                    <button
                        onClick={submitProof}
                        disabled={loading || (!selectedFile && !proofLink.trim())}
                        className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Submitting...' : 'Submit Daily Proof'}
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-lg shadow p-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    Daily Task Tracker 📅
                </h1>
                <p className="text-gray-600">
                    Upload your daily proof to track progress toward your goals
                </p>
                <div className="mt-4 text-sm text-gray-500">
                    Today: {new Date().toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    })}
                </div>
            </div>

            {/* Today's Status */}
            {renderTodayStatus()}

            {/* Proof Form */}
            {renderProofForm()}

            {/* Tips */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">💡 Daily Proof Tips</h3>
                <ul className="space-y-2 text-gray-700">
                    <li>• Take a screenshot or photo of your daily progress</li>
                    <li>• Share links to social media posts, documents, or other proof</li>
                    <li>• Submit your proof before midnight to maintain your streak</li>
                    <li>• Be consistent - even small progress counts!</li>
                </ul>
            </div>
        </div>
    );
};

export default DailyTask;
