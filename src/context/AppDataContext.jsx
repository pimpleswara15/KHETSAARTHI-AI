
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  DEMO_ADMIN_USERS,
  DEMO_BUYER_PROFILE,
  DEMO_FARMER_PROFILE,
  DEMO_VERIFICATION_QUEUE,
} from '../data/demoUsers';
import { INITIAL_DEMO_CROPS } from '../data/demoCrops';
import { DEMO_BUYERS } from '../data/demoBuyers';
import { INITIAL_DEMO_ENQUIRIES } from '../data/demoEnquiries';
import { INITIAL_DEMO_NOTIFICATIONS } from '../data/demoNotifications';
import { DEMO_PREVIOUS_ANALYSES, DEMO_PROFIT_RECORDS } from '../data/demoMarketPrices';
import { useAuth } from './AuthContext';
import { API_CONFIG } from '../services/apiConfig';
import { apiRequest } from '../services/apiClient';
import { buildIntelligenceOverview } from '../engine/overview';

const AppDataContext = createContext(null);

const DEMO_DATA_STORAGE_KEY = 'khetsaarthi-demo-data-v1';

/**
 * Each offline demo role gets its own storage bucket, so a farmer demo
 * session can never inherit buyer or admin demo records.
 */
function demoStorageKey(role) {
  return `${DEMO_DATA_STORAGE_KEY}:${role}`;
}

function readStoredDemoData(role) {
  if (typeof window === 'undefined' || !role) return null;

  try {
    const raw = window.localStorage.getItem(demoStorageKey(role));
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : null;
  } catch (error) {
    console.warn('[KhetSaarthi] Unable to read saved demo data:', error);
    return null;
  }
}

function writeStoredDemoData(role, data) {
  if (typeof window === 'undefined' || !role) return;

  try {
    window.localStorage.setItem(
      demoStorageKey(role),
      JSON.stringify(data)
    );
  } catch (error) {
    console.warn('[KhetSaarthi] Unable to save demo data:', error);
  }
}

function normalizeApiCrop(c, farmerUser, farmerProf) {
  return {
    id: c._id || c.id,
    farmerId: c.farmerId?._id || c.farmerId || farmerUser?._id,
    farmerName: c.farmerName || farmerUser?.name || 'Farmer',
    farmerVerification:
      c.farmerVerificationStatus || farmerProf?.verificationStatus || 'Not Submitted',
    cropName: c.cropName,
    category: c.category || 'Vegetables',
    location: c.farmLocation || farmerProf?.farmLocation || 'India',
    harvestDate: c.harvestDate
      ? String(c.harvestDate).slice(0, 10)
      : '2026-12-11',
    harvestedQtyKg: Number(c.harvestedQuantity) || 0,
    committedQtyKg: Number(c.committedQuantity) || 0,
    availableQtyKg: Number(c.availableQuantity) || 0,
    unit: c.unit || 'kg',
    sellingPricePerKg: Number(c.expectedSellingPrice) || 0,
    estimatedProductionCost:
      c.estimatedProductionCost !== null &&
        c.estimatedProductionCost !== undefined
        ? Number(c.estimatedProductionCost)
        : null,
    status: c.availabilityStatus || 'Available',
    description: c.description || '',
  };
}

export function AppDataProvider({ children }) {
  const {
    isAuthenticated,
    isDemoMode,
    demoRole,
    user,
    profile,
    setUser,
    setProfile,
    token,
  } = useAuth();

  // Restore saved data only for an explicitly selected demo session.
  const [initialDemoData] = useState(() =>
    isDemoMode && demoRole ? readStoredDemoData(demoRole) : null
  );

  // Tracks which demo role's bucket the in-memory records belong to, so a
  // role switch can never write one role's data into another role's bucket.
  const [hydratedRole, setHydratedRole] = useState(() =>
    isDemoMode ? demoRole : null
  );

  const [farmerProfile, setFarmerProfile] = useState(
    () => initialDemoData?.farmerProfile ?? DEMO_FARMER_PROFILE
  );

  const [buyerProfile, setBuyerProfile] = useState(
    () => initialDemoData?.buyerProfile ?? DEMO_BUYER_PROFILE
  );

  const [crops, setCrops] = useState(
    () => initialDemoData?.crops ?? INITIAL_DEMO_CROPS
  );

  const [buyers] = useState(DEMO_BUYERS);

  const [enquiries, setEnquiries] = useState(
    () => initialDemoData?.enquiries ?? INITIAL_DEMO_ENQUIRIES
  );

  const [notifications, setNotifications] = useState(
    () => initialDemoData?.notifications ?? INITIAL_DEMO_NOTIFICATIONS
  );

  const [adminUsers] = useState(DEMO_ADMIN_USERS);

  const [verifications, setVerifications] = useState(
    () => initialDemoData?.verifications ?? DEMO_VERIFICATION_QUEUE
  );

  const [profitRecords] = useState(DEMO_PROFIT_RECORDS);

  const [analysesHistory, setAnalysesHistory] = useState(
    () => initialDemoData?.analysesHistory ?? DEMO_PREVIOUS_ANALYSES
  );

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  // Honest backend sync state. 'synced' is only ever set after a request
  // actually succeeded — never assumed from having a token.
  const [syncState, setSyncState] = useState({
    status: 'idle',
    lastSyncedAt: null,
    message: '',
  });
  // Remembers whether the previous session was an offline demo, so demo records
  // are dropped the moment a real account takes over.
  const wasDemoSession = useRef(false);
  const [verificationDetails, setVerificationDetails] = useState(null);
  const [intelligenceOverview, setIntelligenceOverview] = useState(null);
  const [intelligenceLoading, setIntelligenceLoading] = useState(false);

  const syncFromBackend = useCallback(async () => {
    if (!isAuthenticated || !user || !token) return;

    setDataLoading(true);
    setDataError('');
    setSyncState((prev) => ({ ...prev, status: 'syncing', message: '' }));

    try {
      if (user.role === 'farmer') {
        const [cropsRes, verRes, intelRes, enqRes] = await Promise.all([
          apiRequest(API_CONFIG.endpoints.crops.myCrops, { token }),
          apiRequest(API_CONFIG.endpoints.verification.myStatus, { token }),
          apiRequest(API_CONFIG.endpoints.intelligence.overview, { token }),
          apiRequest(API_CONFIG.endpoints.intelligence.enquiries, { token }),
        ]);

        const verStatus =
          verRes.data?.verificationStatus ||
          profile?.verificationStatus ||
          'Not Submitted';

        setVerificationDetails(verRes.data);

        setFarmerProfile({
          id: user._id,
          role: 'farmer',
          fullName: user.name,
          phone: user.mobile,
          email: user.email,
          location: profile?.farmLocation || 'India',
          farmName: profile?.farmName || 'My Farm',
          farmSizeAcres: profile?.farmSize || 0,
          preferredLanguage: user.preferredLanguage || 'en',
          verificationStatus: verStatus,
        });

        const mappedCrops = (cropsRes.data || []).map((c) =>
          normalizeApiCrop(c, user, {
            ...profile,
            verificationStatus: verStatus,
          })
        );

        setCrops(mappedCrops);
        setIntelligenceOverview(intelRes.data || null);
        setEnquiries(enqRes.data || []);

        if (intelRes.data?.recentLogs) {
          setAnalysesHistory(
            intelRes.data.recentLogs.map((log) => ({
              id: log._id,
              date: log.createdAt
                ? String(log.createdAt).slice(0, 10)
                : '',
              tool: log.module,
              crop: log.cropName || 'Farm Portfolio',
              summary: log.summary,
              estimatedImpact: log.estimatedImpact || '—',
            }))
          );
        }
      } else if (user.role === 'buyer') {
        const [oppRes, buyerEnqRes] = await Promise.all([
          apiRequest(API_CONFIG.endpoints.buyer.opportunities, { token }),
          apiRequest(API_CONFIG.endpoints.buyer.enquiries, { token }),
        ]);

        setBuyerProfile({
          id: user._id,
          role: 'buyer',
          businessName: profile?.businessName || user.name,
          contactPerson: user.name,
          phone: user.mobile,
          email: user.email,
          businessType: profile?.businessType || 'Grocery Shop',
          location: profile?.businessLocation || 'India',
          preferredCrops: profile?.interestedCrops || [],
          requiredMonthlyKg: profile?.requiredQuantity || 0,
          description: '',
        });

        const mappedOpps = (oppRes.data || []).map((o) => ({
          id: o.id,
          farmerId: o.id,
          farmerName: o.farmerName,
          farmerVerification:
            o.farmerVerificationStatus || 'Not Submitted',
          cropName: o.cropName,
          category: o.category,
          location: o.farmLocation,
          harvestDate: o.harvestDate
            ? String(o.harvestDate).slice(0, 10)
            : '',
          harvestedQtyKg: o.availableQuantity,
          committedQtyKg: 0,
          availableQtyKg: o.availableQuantity,
          unit: o.unit || 'kg',
          sellingPricePerKg: o.expectedSellingPrice,
          status: o.availabilityStatus,
          description: o.description || '',
        }));

        setCrops(mappedOpps);
        setEnquiries(buyerEnqRes.data || []);
      } else if (user.role === 'admin') {
        const verListRes = await apiRequest(
          API_CONFIG.endpoints.verification.adminList,
          { token }
        );

        const mappedVer = (verListRes.data || []).map((v) => ({
          id: v.id,
          farmerId: v.farmerId,
          farmerName: v.farmerName,
          location: v.farmLocation,
          farmName: v.farmName,
          submittedAt: v.submittedAt
            ? String(v.submittedAt).slice(0, 10)
            : '—',
          documentType: v.documentType,
          referenceMask: v.hasPrivateDocumentOnFile
            ? 'Private Document Stored'
            : 'Metadata Only',
          status: v.verificationStatus,
          adminNotes: v.adminNotes || '',
        }));

        setVerifications(mappedVer);
      }

      setSyncState({
        status: 'synced',
        lastSyncedAt: Date.now(),
        message: '',
      });
    } catch (err) {
      setDataError(err.message || 'Failed to load data from server.');
      setSyncState({
        status: 'error',
        lastSyncedAt: null,
        message: err.message || 'Failed to load data from server.',
      });
    } finally {
      setDataLoading(false);
    }
  }, [isAuthenticated, user, profile, token]);

  // Load backend data for real accounts.
  // Keep local demo data intact during an explicit demo session.
  useEffect(() => {
    if (isAuthenticated && user) {
      // Leaving an offline demo: never let demo records stand in for a real
      // account's data while the first sync is in flight or if it fails.
      if (wasDemoSession.current) {
        wasDemoSession.current = false;
        setCrops([]);
        setEnquiries([]);
        setNotifications([]);
        setVerifications([]);
        setAnalysesHistory([]);
        setVerificationDetails(null);
        setIntelligenceOverview(null);
      }
      syncFromBackend();
    } else if (!isDemoMode) {
      wasDemoSession.current = false;
      setFarmerProfile(DEMO_FARMER_PROFILE);
      setBuyerProfile(DEMO_BUYER_PROFILE);
      setCrops(INITIAL_DEMO_CROPS);
      setEnquiries(INITIAL_DEMO_ENQUIRIES);
      setNotifications(INITIAL_DEMO_NOTIFICATIONS);
      setVerifications(DEMO_VERIFICATION_QUEUE);
      setAnalysesHistory(DEMO_PREVIOUS_ANALYSES);
      setVerificationDetails(null);
      setIntelligenceOverview(null);
      setDataError('');
      setSyncState({ status: 'idle', lastSyncedAt: null, message: '' });
    } else {
      wasDemoSession.current = true;
    }
  }, [isAuthenticated, isDemoMode, user, syncFromBackend]);

  // Hydrate saved demo data whenever a demo role is entered or switched.
  // Every switch starts from that role's own bucket, or that role's defaults,
  // so one demo role can never inherit another role's records.
  useEffect(() => {
    if (!isDemoMode || !demoRole) {
      setHydratedRole(null);
      return;
    }

    const saved = readStoredDemoData(demoRole);

    setFarmerProfile(saved?.farmerProfile ?? DEMO_FARMER_PROFILE);
    setBuyerProfile(saved?.buyerProfile ?? DEMO_BUYER_PROFILE);
    setCrops(Array.isArray(saved?.crops) ? saved.crops : INITIAL_DEMO_CROPS);
    setEnquiries(
      Array.isArray(saved?.enquiries) ? saved.enquiries : INITIAL_DEMO_ENQUIRIES
    );
    setNotifications(
      Array.isArray(saved?.notifications)
        ? saved.notifications
        : INITIAL_DEMO_NOTIFICATIONS
    );
    setVerifications(
      Array.isArray(saved?.verifications)
        ? saved.verifications
        : DEMO_VERIFICATION_QUEUE
    );
    setAnalysesHistory(
      Array.isArray(saved?.analysesHistory)
        ? saved.analysesHistory
        : DEMO_PREVIOUS_ANALYSES
    );
    setVerificationDetails(null);
    setIntelligenceOverview(null);
    setDataError('');

    setHydratedRole(demoRole);
  }, [isDemoMode, demoRole]);

  // Save local changes only while in demo mode, and only into the bucket that
  // was actually hydrated — a role switch must never overwrite the new role's
  // stored records with the previous role's in-memory state.
  useEffect(() => {
    if (!isDemoMode || !hydratedRole || hydratedRole !== demoRole) return;

    writeStoredDemoData(hydratedRole, {
      farmerProfile,
      buyerProfile,
      crops,
      enquiries,
      notifications,
      verifications,
      analysesHistory,
    });
  }, [
    isDemoMode,
    hydratedRole,
    demoRole,
    farmerProfile,
    buyerProfile,
    crops,
    enquiries,
    notifications,
    verifications,
    analysesHistory,
  ]);

  const farmerCrops =
    isAuthenticated && user?.role === 'farmer'
      ? crops
      : crops.filter((c) => c.farmerId === farmerProfile.id);

  const refreshIntelligence = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'farmer' || !token) {
      return null;
    }

    setIntelligenceLoading(true);

    try {
      const res = await apiRequest(
        API_CONFIG.endpoints.intelligence.overview,
        { token }
      );

      setIntelligenceOverview(res.data || null);
      return res.data;
    } catch {
      return null;
    } finally {
      setIntelligenceLoading(false);
    }
  }, [isAuthenticated, user, token]);

  const activeIntelligence =
    isAuthenticated && user?.role === 'farmer' && intelligenceOverview
      ? intelligenceOverview
      : buildIntelligenceOverview({
        farmerCrops,
        buyers,
        enquiries,
        farmerProfile,
      });

  const addNotification = (notif) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        timestamp: new Date().toISOString(),
        read: false,
        ...notif,
      },
      ...prev,
    ]);
  };

  const addCrop = async (cropData) => {
    if (isAuthenticated && user?.role === 'farmer') {
      const res = await apiRequest(API_CONFIG.endpoints.crops.create, {
        method: 'POST',
        token,
        body: {
          cropName: cropData.cropName,
          category: cropData.category,
          harvestDate: cropData.harvestDate,
          harvestedQuantity: cropData.harvestedQtyKg,
          availableQuantity: cropData.availableQtyKg,
          committedQuantity: cropData.committedQtyKg || 0,
          unit: cropData.unit || 'kg',
          expectedSellingPrice: cropData.sellingPricePerKg,
          estimatedProductionCost:
            cropData.estimatedProductionCost !== '' &&
              cropData.estimatedProductionCost !== undefined
              ? cropData.estimatedProductionCost
              : null,
          availabilityStatus: cropData.status || 'Available',
          description: cropData.description || '',
        },
      });

      const created = normalizeApiCrop(res.data, user, farmerProfile);
      setCrops((prev) => [created, ...prev]);
      refreshIntelligence();
      return created;
    }

    const newCrop = {
      id: `crop-${Date.now()}`,
      farmerId: farmerProfile.id,
      farmerName: farmerProfile.fullName,
      farmerVerification: farmerProfile.verificationStatus,
      location: farmerProfile.location,
      ...cropData,
    };

    setCrops((prev) => [newCrop, ...prev]);

    addNotification({
      category: 'BachatAI Recommendation',
      titleKey: 'notifications.dynamic.cropAddedTitle',
      titleParams: {
        crop: newCrop.cropName,
        qty: newCrop.availableQtyKg,
      },
      descriptionKey: 'notifications.dynamic.cropAddedBody',
      actionKey: 'notifications.dynamic.openStudio',
      title: `Crop Added: ${newCrop.cropName} (${newCrop.availableQtyKg} kg)`,
      description: 'Demo record added locally.',
      actionLabel: 'Open BachatAI Studio',
      actionRoute: '/farmer/bachat-ai?tab=surplus',
    });

    return newCrop;
  };

  const updateCrop = async (cropId, updates) => {
    if (isAuthenticated && user?.role === 'farmer') {
      const payload = {};

      if (updates.cropName !== undefined) payload.cropName = updates.cropName;
      if (updates.category !== undefined) payload.category = updates.category;
      if (updates.harvestDate !== undefined) payload.harvestDate = updates.harvestDate;
      if (updates.harvestedQtyKg !== undefined) payload.harvestedQuantity = updates.harvestedQtyKg;
      if (updates.availableQtyKg !== undefined) payload.availableQuantity = updates.availableQtyKg;
      if (updates.committedQtyKg !== undefined) payload.committedQuantity = updates.committedQtyKg;
      if (updates.unit !== undefined) payload.unit = updates.unit;
      if (updates.sellingPricePerKg !== undefined) payload.expectedSellingPrice = updates.sellingPricePerKg;
      if (updates.estimatedProductionCost !== undefined) payload.estimatedProductionCost = updates.estimatedProductionCost;
      if (updates.status !== undefined) payload.availabilityStatus = updates.status;
      if (updates.description !== undefined) payload.description = updates.description;

      const res = await apiRequest(
        API_CONFIG.endpoints.crops.byId(cropId),
        {
          method: 'PUT',
          token,
          body: payload,
        }
      );

      const updated = normalizeApiCrop(res.data, user, farmerProfile);
      setCrops((prev) =>
        prev.map((c) => (c.id === cropId ? updated : c))
      );

      refreshIntelligence();
      return updated;
    }

    setCrops((prev) =>
      prev.map((c) => (c.id === cropId ? { ...c, ...updates } : c))
    );

    return null;
  };

  const deleteCrop = async (cropId) => {
    if (isAuthenticated && user?.role === 'farmer') {
      await apiRequest(API_CONFIG.endpoints.crops.byId(cropId), {
        method: 'DELETE',
        token,
      });
    }

    setCrops((prev) => prev.filter((c) => c.id !== cropId));

    if (isAuthenticated && user?.role === 'farmer') {
      refreshIntelligence();
    }
  };

  const saveFarmerProfile = async (updates) => {
    if (isAuthenticated && user?.role === 'farmer') {
      const res = await apiRequest(
        API_CONFIG.endpoints.auth.profile,
        {
          method: 'PUT',
          token,
          body: {
            name: updates.fullName,
            mobile: updates.phone,
            farmLocation: updates.location,
            farmName: updates.farmName,
            farmSize: updates.farmSizeAcres,
          },
        }
      );

      setUser(res.data.user);
      setProfile(res.data.profile);

      setFarmerProfile((prev) => ({
        ...prev,
        ...updates,
      }));

      return;
    }

    setFarmerProfile((prev) => ({
      ...prev,
      ...updates,
    }));
  };

  const submitFarmerVerification = async (fileOrLabel) => {
    if (isAuthenticated && user?.role === 'farmer') {
      let res;

      if (typeof File !== 'undefined' && fileOrLabel instanceof File) {
        const fd = new FormData();
        fd.append('document', fileOrLabel);
        fd.append('documentType', 'Optional Kisan Card / Farm Record');

        res = await apiRequest(
          API_CONFIG.endpoints.verification.submit,
          {
            method: 'POST',
            token,
            body: fd,
            isFormData: true,
          }
        );
      } else {
        res = await apiRequest(
          API_CONFIG.endpoints.verification.submit,
          {
            method: 'POST',
            token,
            body: {
              documentType:
                typeof fileOrLabel === 'string' && fileOrLabel
                  ? fileOrLabel
                  : 'Optional Kisan Card / Farm Record (Voluntary)',
            },
          }
        );
      }

      setVerificationDetails(res.data);

      setFarmerProfile((prev) => ({
        ...prev,
        verificationStatus: res.data.verificationStatus,
      }));

      return res.data;
    }

    setFarmerProfile((prev) => ({
      ...prev,
      verificationStatus: 'Pending',
      submittedDocumentName:
        typeof fileOrLabel === 'string'
          ? fileOrLabel
          : fileOrLabel?.name || 'optional_demo_doc.pdf',
    }));

    return null;
  };

  const reviewVerification = async (
    verificationId,
    newStatus,
    adminNotes = ''
  ) => {
    if (isAuthenticated && user?.role === 'admin') {
      await apiRequest(
        API_CONFIG.endpoints.verification.adminReview(verificationId),
        {
          method: 'PATCH',
          token,
          body: {
            status: newStatus,
            adminNotes,
          },
        }
      );

      setVerifications((prev) =>
        prev.map((v) =>
          v.id === verificationId
            ? { ...v, status: newStatus, adminNotes }
            : v
        )
      );

      return;
    }

    setVerifications((prev) =>
      prev.map((v) =>
        v.id === verificationId
          ? { ...v, status: newStatus }
          : v
      )
    );
  };

  const createEnquiry = async (enqInput) => {
    if (isAuthenticated && user?.role === 'farmer' && token) {
      const res = await apiRequest(
        API_CONFIG.endpoints.intelligence.enquiries,
        {
          method: 'POST',
          token,
          body: {
            buyerProfileId: enqInput.buyerProfileId || enqInput.buyerId,
            cropId: enqInput.cropId,
            requestedQuantityKg: Number(enqInput.requestedQtyKg),
            proposedPricePerKg: enqInput.proposedPricePerKg
              ? Number(enqInput.proposedPricePerKg)
              : null,
            message: enqInput.message || '',
          },
        }
      );

      setEnquiries((prev) => [res.data, ...prev]);
      refreshIntelligence();
      return res.data;
    }

    if (isAuthenticated && user?.role === 'buyer' && token) {
      const res = await apiRequest(
        API_CONFIG.endpoints.buyer.enquiries,
        {
          method: 'POST',
          token,
          body: {
            cropId: enqInput.cropId,
            requestedQuantityKg: Number(enqInput.requestedQtyKg),
            proposedPricePerKg: enqInput.proposedPricePerKg
              ? Number(enqInput.proposedPricePerKg)
              : null,
            message: enqInput.message || '',
          },
        }
      );

      await syncFromBackend();
      return res.data;
    }

    const newEnq = {
      id: `enq-${Date.now()}`,
      ...enqInput,
      requestedQtyKg: Number(enqInput.requestedQtyKg) || 0,
      proposedPricePerKg: enqInput.proposedPricePerKg
        ? Number(enqInput.proposedPricePerKg)
        : null,
      date: new Date().toISOString().slice(0, 10),
      status: 'Pending',
    };

    setEnquiries((prev) => [newEnq, ...prev]);

    addNotification({
      category: 'Buyer Enquiry',
      titleKey: 'notifications.dynamic.enquiryTitle',
      titleParams: {
        crop: enqInput.cropName,
        qty: newEnq.requestedQtyKg,
      },
      descriptionKey: 'notifications.dynamic.enquiryBody',
      descriptionParams: {
        buyer: enqInput.buyerName,
        farmer: enqInput.farmerName,
      },
      actionKey: 'notifications.dynamic.viewEnquiries',
      title: `Enquiry Recorded (Demo): ${enqInput.cropName} (${newEnq.requestedQtyKg} kg)`,
      description: `${enqInput.buyerName} ↔ ${enqInput.farmerName}`,
      actionLabel: 'View Enquiries',
      actionRoute: '/farmer/buyers',
    });

    return newEnq;
  };

  const updateEnquiryStatus = async (enquiryId, status) => {
    if (
      isAuthenticated &&
      token &&
      (user?.role === 'farmer' || user?.role === 'buyer')
    ) {
      const endpoint =
        user.role === 'farmer'
          ? API_CONFIG.endpoints.intelligence.enquiryStatus(enquiryId)
          : API_CONFIG.endpoints.buyer.enquiryStatus(enquiryId);

      await apiRequest(endpoint, {
        method: 'PATCH',
        token,
        body: { status },
      });

      await syncFromBackend();
      return;
    }

    setEnquiries((prev) =>
      prev.map((e) =>
        e.id === enquiryId ? { ...e, status } : e
      )
    );
  };

  const toggleNotificationRead = (notifId, readState) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notifId
          ? { ...n, read: readState ?? !n.read }
          : n
      )
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read: true }))
    );
  };

  const recordAnalysis = ({
    tool,
    crop,
    summary,
    estimatedImpact,
  }) => {
    setAnalysesHistory((prev) => [
      {
        id: `ana-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        tool,
        crop,
        summary,
        estimatedImpact,
      },
      ...prev,
    ]);
  };

  const resetDemoData = () => {
    setFarmerProfile(DEMO_FARMER_PROFILE);
    setBuyerProfile(DEMO_BUYER_PROFILE);
    setCrops(INITIAL_DEMO_CROPS);
    setEnquiries(INITIAL_DEMO_ENQUIRIES);
    setNotifications(INITIAL_DEMO_NOTIFICATIONS);
    setVerifications(DEMO_VERIFICATION_QUEUE);
    setAnalysesHistory(DEMO_PREVIOUS_ANALYSES);
    setVerificationDetails(null);
    setIntelligenceOverview(null);
    setDataError('');

    if (typeof window !== 'undefined' && demoRole) {
      try {
        window.localStorage.removeItem(demoStorageKey(demoRole));
      } catch (error) {
        console.warn('[KhetSaarthi] Unable to clear saved demo data:', error);
      }
    }
  };

  return (
    <AppDataContext.Provider
      value={{
        dataLoading,
        dataError,
        syncState,
        syncFromBackend,
        intelligenceOverview: activeIntelligence,
        intelligenceLoading,
        refreshIntelligence,
        farmerProfile,
        setFarmerProfile,
        saveFarmerProfile,
        verificationDetails,
        buyerProfile,
        setBuyerProfile,
        crops,
        farmerCrops,
        addCrop,
        updateCrop,
        deleteCrop,
        buyers,
        enquiries,
        createEnquiry,
        updateEnquiryStatus,
        notifications,
        toggleNotificationRead,
        markAllNotificationsRead,
        adminUsers,
        verifications,
        submitFarmerVerification,
        reviewVerification,
        profitRecords,
        analysesHistory,
        recordAnalysis,
        resetDemoData,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);

  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }

  return ctx;
}
