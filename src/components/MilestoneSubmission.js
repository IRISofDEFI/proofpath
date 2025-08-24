import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { toast } from 'react-toastify';

const MilestoneSubmission = () => {
    const { currentUser, userProfile } = useAuth();
    const [selectedMilestone, setSelectedMilestone] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [proofLink, setProofLink] = useState('');
    const [proofType, setProofType] = useState('file');
    const [loading, setLoading] = useState(false);
    const [submissions, setSubmissions] = useState({});

    // Load existing submissions
    useEffect(() => {
        const loadSubmissions = async () => {
            if (!currentUser) return;

            try {
                const submissionsRef = collection(db, 'milestoneSubmissions');
                const q = query(submissionsRef, where('userId', '==', currentUser.uid));
                const querySnapshot = await getDocs(q);
                
                const userSubmissions = {};
                querySnapshot.forEach((doc) => {
                    const data = doc.data();
                    userSubmissions[data.milestone] = data;
                });
                
                setSubmissions(userSubmissions);
            } catch (error) {
                console.error('Error loading submissions:', error);
            }
        };

        loadSubmissions();
    }, [currentUser]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Validate file type
            const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!validTypes.includes(file.type)) {
                toast.error('Please select a valid image file (JPEG, PNG, GIF, WebP)');
                return;
            }
            
            // Validate file size (10MB limit for milestone proofs)
            if (file.size > 10 * 1024 * 1024) {
                toast.error('File size must be less than 10MB');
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
        const fileName = `${currentUser.uid}_milestone_${selectedMilestone}_${Date.now()}`;
        const storageRef = ref(storage, `milestone-proofs/${fileName}`);
        const snapshot = await uploadBytes(storageRef, file);
        return await getDownloadURL(snapshot.ref);
    };

    const submitMilestoneProof = async () => {
        if (!currentUser || !selectedMilestone) return;

        setLoading(true);
        try {
            // Check if goal exists
            const goal = userProfile?.goals?.[selectedMilestone];
            if (!goal?.description) {
                toast.error(`No ${selectedMilestone}-day goal found. Please set your goals first.`);
                setLoading(false);
                return;
            }

            // Check if already submitted
            if (submissions[selectedMilestone]) {
                toast.error(`Milestone ${selectedMilestone}-day proof already submitted`);
                setLoading(false);
                return;
            }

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

            // Create submission document
            const submissionId = `${currentUser.uid}_${selectedMilestone}`;
            const submissionDoc = {
                id: submissionId,
                userId: currentUser.uid,
                userName: userProfile?.displayName || 'Unknown',
                milestone: parseInt(selectedMilestone),
                goalDescription: goal.description,
                requiredProof: goal.proofType,
                proof: proofData,
                status: 'pending',
                submittedAt: new Date()
            };

            // Save to Firestore
            await setDoc(doc(db, 'milestoneSubmissions', submissionId), submissionDoc);
            
            // Update local state
            setSubmissions(prev => ({
                ...prev,
                [selectedMilestone]: submissionDoc
            }));

            // Reset form
            setSelectedMilestone('');
            setSelectedFile(null);
            setProofLink('');
            
            toast.success(`${selectedMilestone}-day milestone proof submitted successfully! 🎉`);
        } catch (error) {
            console.error('Error submitting milestone proof:', error);
            toast.error('Error submitting proof: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const renderMilestoneCard = (milestone) => {
        const goal = userProfile?.goals?.[milestone];
        const submission = submissions[milestone];
        
        if (!goal?.description) {
            return (
                <div key={milestone} className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center mb-4">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold mr-3 ${
                            milestone === 30 ? 'bg-yellow-500' : 
                            milestone === 60 ? 'bg-gray-400' : 'bg-yellow-600'
                        }`}>
                            {milestone === 30 ? '🥉' : milestone === 60 ? '🥈' : '🥇'}
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">
                            {milestone}-Day Goal
                        </h3>
                    </div>
                    <p className="text-gray-500">No goal set for this milestone</p>
                </div>
            );
        }

        return (
            <div key={milestone} className="bg-white rounded-lg shadow p-6 border border-gray-200">
                <div className="flex items-center mb-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold mr-3 ${
                        milestone === 30 ? 'bg-yellow-500' : 
                        milestone === 60 ? 'bg-gray-400' : 'bg-yellow-600'
                    }`}>
                        {milestone === 30 ? '🥉' : milestone === 60 ? '🥈' : '🥇'}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">
                        {milestone}-Day Goal
                    </h3>
                </div>

                <div className="space-y-4">
                    <div>
                        <h4 className="font-medium text-gray-900 mb-2">Goal Description</h4>
                        <p className="text-gray-700">{goal.description}</p>
                    </div>

                    <div>
                        <h4 className="font-medium text-gray-900 mb-2">Required Proof</h4>
                        <p className="text-gray-700">{goal.proofType}</p>
                    </div>

                    {submission ? (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-center mb-2">
                                <span className="text-blue-600 mr-2">📤</span>
                                <span className="font-medium text-blue-900">Proof Submitted</span>
                            </div>
                            <p className="text-blue-700 text-sm">
                                Status: <span className={`font-medium ${
                                    submission.status === 'approved' ? 'text-green-600' :
                                    submission.status === 'rejected' ? 'text-red-600' :
                                    'text-yellow-600'
                                }`}>
                                    {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                                </span>
                            </p>
                            <p className="text-blue-700 text-sm">
                                Submitted: {new Date(submission.submittedAt.toDate()).toLocaleDateString()}
                            </p>
                            {submission.status === 'rejected' && submission.rejectionReason && (
                                <p className="text-red-700 text-sm mt-2">
                                    <strong>Reason:</strong> {submission.rejectionReason}
                                </p>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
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
                                            id={`file-upload-${milestone}`}
                                        />
                                        <label htmlFor={`file-upload-${milestone}`} className="cursor-pointer">
                                            <div className="text-gray-600">
                                                <span className="text-2xl mb-2 block">📷</span>
                                                <p className="text-sm">
                                                    {selectedFile ? selectedFile.name : 'Click to upload or drag and drop'}
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    PNG, JPG, GIF, WebP up to 10MB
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

                            <button
                                onClick={() => {
                                    setSelectedMilestone(milestone);
                                    submitMilestoneProof();
                                }}
                                disabled={loading || (!selectedFile && !proofLink.trim())}
                                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Submitting...' : `Submit ${milestone}-Day Proof`}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-lg shadow p-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    Milestone Proof Submission 🏆
                </h1>
                <p className="text-gray-600">
                    Submit proof for your completed milestone goals to earn NFT rewards
                </p>
            </div>

            {/* Milestone Cards */}
            <div className="space-y-6">
                {[30, 60, 90].map(renderMilestoneCard)}
            </div>

            {/* Guidelines */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-blue-900 mb-3">📋 Submission Guidelines</h3>
                <ul className="space-y-2 text-blue-800">
                    <li>• Ensure you have reached the milestone date before submitting</li>
                    <li>• Provide clear proof that demonstrates goal achievement</li>
                    <li>• Match the proof type specified in your goal requirements</li>
                    <li>• Admin will review your submission and approve/reject within 24 hours</li>
                    <li>• Only approved submissions can mint NFT badges</li>
                </ul>
            </div>
        </div>
    );
};

export default MilestoneSubmission;
