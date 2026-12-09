import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    orderBy,
    query,
    updateDoc,
} from "firebase/firestore";

import { db } from "./firebase";

export async function getDiscoveries(userId: string) {
  const discoveriesRef = collection(db, "users", userId, "discoveries");

  const discoveriesQuery = query(discoveriesRef, orderBy("date", "desc"));

  const snapshot = await getDocs(discoveriesQuery);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

export async function addDiscovery(
  userId: string,
  discovery: {
    title: string;
    description: string;
    image: string;
    coordinates: {
      latitude: number;
      longitude: number;
    } | null;
    date: string;
  },
) {
  const discoveriesRef = collection(db, "users", userId, "discoveries");

  const result = await addDoc(discoveriesRef, {
    ...discovery,
    userId,
  });

  return result.id;
}

export async function updateDiscovery(
  userId: string,
  discoveryId: string,
  updates: {
    title: string;
    description: string;
  },
) {
  const discoveryRef = doc(db, "users", userId, "discoveries", discoveryId);

  await updateDoc(discoveryRef, updates);
}

export async function deleteDiscovery(userId: string, discoveryId: string) {
  const discoveryRef = doc(db, "users", userId, "discoveries", discoveryId);

  await deleteDoc(discoveryRef);
}
