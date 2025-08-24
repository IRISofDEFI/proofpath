import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { toast } from 'react-toastify';

const AdminDashboard = () => {
    const { currentUser, isAdmin } = useAuth();
    const [milestoneSubmissions, setMilestoneSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);

    // Check if user is admin
    useEffect(() => {
        if (!isAdmin()) {
            toast.error('Access denied. Admin privileges required.');
            return;
        }
    }, [isAdmin]);

    // Load milestone submissions
    useEffect(() => {
        const loadSubmissions = async () => {
            if (!isAdmin()) return;

            try {
                const submissionsRef = collection(db, 'milestoneSubmissions');
                const q = query(submissionsRef, where('status', '==', 'pending'));
                const querySnapshot = await getDocs(q);

                const submissions = [];
                querySnapshot.forEach((doc) => {
                    submissions.push({
                        id: doc.id,
                        ...doc.data()
                    });
                });

                setMilestoneSubmissions(submissions);
            } catch (error) {
                console.error('Error loading submissions:', error);
                toast.error('Error loading submissions');
            } finally {
                setLoading(false);
            }
        };

        loadSubmissions();
    }, [isAdmin]);

    const handleApprove = async (submissionId, userId, milestone) => {
        setProcessing(true);
        try {
            // Update submission status
            await updateDoc(doc(db, 'milestoneSubmissions', submissionId), {
                status: 'approved',
                approvedAt: new Date(),
                approvedBy: currentUser.uid
            });

            // Update user's goal completion status
            const userRef = doc(db, 'users', userId);
            await updateDoc(userRef, {
                [`goals.${milestone}.completed`]: true,
                [`goals.${milestone}.completedAt`]: new Date()
            });

            // Remove from pending list
            setMilestoneSubmissions(prev =>
                prev.filter(sub => sub.id !== submissionId)
            );

            toast.success(`Milestone ${milestone}-day goal approved! 🎉`);
        } catch (error) {
            console.error('Error approving submission:', error);
            toast.error('Error approving submission');
        } finally {
            setProcessing(false);
        }
    };

    const handleReject = async (submissionId, reason) => {
        setProcessing(true);
        try {
            await updateDoc(doc(db, 'milestoneSubmissions', submissionId), {
                status: 'rejected',
                rejectedAt: new Date(),
                rejectedBy: currentUser.uid,
                rejectionReason: reason
            });

            // Remove from pending list
            setMilestoneSubmissions(prev =>
                prev.filter(sub => sub.id !== submissionId)
            );

            toast.success('Submission rejected');
        } catch (error) {
            console.error('Error rejecting submission:', error);
            toast.error('Error rejecting submission');
        } finally {
            setProcessing(false);
        }
    };

    const renderSubmission = (submission) => (
        <div key={submission.id} className="bg-white rounded-lg shadow p-6 border border-gray-200">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                        {submission.userName} - {submission.milestone}-Day Goal
                    </h3>
                    <p className="text-sm text-gray-500">
                        Submitted: {new Date(submission.submittedAt.toDate()).toLocaleString()}
                    </p>
                </div>
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded">
                    Pending Review
                </span>
            </div>

            <div className="space-y-4">
                {/* Goal Details */}
                <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2">Goal Details</h4>
                    <p className="text-gray-700 mb-2">{submission.goalDescription}</p>
                    <p className="text-sm text-gray-500">
                        <strong>Required proof:</strong> {submission.requiredProof}
                    </p>
                </div>

                {/* Submitted Proof */}
                <div className="bg-blue-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2">Submitted Proof</h4>
                    {submission.proof.type === 'file' ? (
                        <div>
                            <p className="text-sm text-gray-600 mb-2">
                                <strong>File:</strong> {submission.proof.fileName}
                            </p>
                            <img
                                src={submission.proof.url}
                                alt="Proof"
                                className="max-w-full h-auto rounded border"
                                style={{ maxHeight: '300px' }}
                            />
                        </div>
                    ) : (
                        <div>
                            <p className="text-sm text-gray-600 mb-2">
                                <strong>Link:</strong>
                                <a
                                    href={submission.proof.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline ml-1"
                                >
                                    {submission.proof.url}
                                </a>
                            </p>
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3">
                    <button
                        onClick={() => handleApprove(submission.id, submission.userId, submission.milestone)}
                        disabled={processing}
                        className="flex-1 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {processing ? 'Processing...' : '✅ Approve'}
                    </button>
                    <button
                        onClick={() => {
                            const reason = prompt('Please provide a reason for rejection:');
                            if (reason) {
                                handleReject(submission.id, reason);
                            }
                        }}
                        disabled={processing}
                        className="flex-1 bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {processing ? 'Processing...' : '❌ Reject'}
                    </button>
                </div>
            </div>
        </div>
    );

    if (!isAdmin()) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="bg-white rounded-lg shadow p-8 text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
                    <p className="text-gray-600">You don't have permission to access the admin dashboard.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <h1 className="text-xl font-bold text-gray-900">🏆 ProofPath Admin</h1>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            Milestone Verification Dashboard 🔍
                        </h1>
                        <p className="text-gray-600">
                            Review and approve milestone submissions for NFT rewards
                        </p>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white rounded-lg shadow p-6 text-center">
                            <div className="text-3xl font-bold text-yellow-600">
                                {milestoneSubmissions.length}
                            </div>
                            <div className="text-sm text-gray-600">Pending Reviews</div>
                        </div>
                        <div className="bg-white rounded-lg shadow p-6 text-center">
                            <div className="text-3xl font-bold text-green-600">
                                {milestoneSubmissions.filter(s => s.status === 'approved').length}
                            </div>
                            <div className="text-sm text-gray-600">Approved Today</div>
                        </div>
                        <div className="bg-white rounded-lg shadow p-6 text-center">
                            <div className="text-3xl font-bold text-red-600">
                                {milestoneSubmissions.filter(s => s.status === 'rejected').length}
                            </div>
                            <div className="text-sm text-gray-600">Rejected Today</div>
                        </div>
                    </div>

                    {/* Submissions */}
                    {loading ? (
                        <div className="bg-white rounded-lg shadow p-6 text-center">
                            <p className="text-gray-600">Loading submissions...</p>
                        </div>
                    ) : milestoneSubmissions.length === 0 ? (
                        <div className="bg-white rounded-lg shadow p-6 text-center">
                            <div className="text-4xl mb-4">🎉</div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                No Pending Submissions
                            </h3>
                            <p className="text-gray-600">
                                All milestone submissions have been reviewed!
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <h2 className="text-lg font-semibold text-gray-900">
                                Pending Milestone Submissions
                            </h2>
                            {milestoneSubmissions.map(renderSubmission)}
                        </div>
                    )}

                    {/* Guidelines */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                        <h3 className="text-lg font-semibold text-blue-900 mb-3">📋 Verification Guidelines</h3>
                        <ul className="space-y-2 text-blue-800">
                            <li>• <strong>Approve</strong> if the proof clearly demonstrates goal achievement</li>
                            <li>• <strong>Reject</strong> if proof is insufficient, fake, or doesn't match the goal</li>
                            <li>• Check that the proof matches the required proof type specified in the goal</li>
                            <li>• Ensure the milestone date has been reached before approving</li>
                            <li>• Be consistent with verification standards across all users</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
