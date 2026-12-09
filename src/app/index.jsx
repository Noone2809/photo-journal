import { Ionicons } from "@expo/vector-icons";
import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../hooks/useAuth";
import { logoutUser } from "../services/auth";
import {
  addDiscovery,
  deleteDiscovery,
  getDiscoveries,
  updateDiscovery,
} from "../services/discoveries";

const PHOTO_DIRECTORY = new Directory(Paths.document, "journal-photos");

export default function HomeScreen() {
  const { user } = useAuth();

  const username = user?.displayName || user?.email?.split("@")[0] || "there";

  const [entries, setEntries] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [coordinates, setCoordinates] = useState(null);

  const [detailsVisible, setDetailsVisible] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function handleLogout() {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          try {
            await logoutUser();
          } catch (error) {
            console.error(error);
            Alert.alert("Error", "Unable to log out. Please try again.");
          }
        },
      },
    ]);
  }

  useEffect(() => {
    if (!user?.uid) {
      setEntries([]);
      setLoading(false);
      return;
    }

    loadEntries(user.uid);
  }, [user?.uid]);

  async function loadEntries(userId) {
    try {
      setLoading(true);

      const savedEntries = await getDiscoveries(userId);

      setEntries(savedEntries);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Unable to load your discoveries.");
    } finally {
      setLoading(false);
    }
  }

  async function takePhoto() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow camera access to take photos.",
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setPhoto(result.assets[0]);
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Camera Error", "Unable to take a photograph.");
    }
  }

  async function choosePhoto() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setPhoto(result.assets[0]);
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Photo Library Error", "Unable to select a photograph.");
    }
  }

  function enableLocation() {
    Alert.alert(
      "Add Location",
      "Photo Journal would like to access your current location to save the GPS coordinates with this discovery. Do you agree?",
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => setLocationEnabled(false),
        },
        {
          text: "Agree",
          onPress: async () => {
            try {
              const permission =
                await Location.requestForegroundPermissionsAsync();

              if (!permission.granted) {
                setLocationEnabled(false);
                Alert.alert(
                  "Location Permission Required",
                  "Location access was not granted. You can enable it in your device settings.",
                );
                return;
              }

              const currentLocation = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
              });

              setCoordinates({
                latitude: currentLocation.coords.latitude,
                longitude: currentLocation.coords.longitude,
              });

              setLocationEnabled(true);
            } catch (error) {
              console.error(error);
              setLocationEnabled(false);
              Alert.alert(
                "Location Error",
                "Unable to get your current location. Please try again.",
              );
            }
          },
        },
      ],
    );
  }

  function toggleLocation(value) {
    if (value) {
      enableLocation();
    } else {
      setLocationEnabled(false);
      setCoordinates(null);
    }
  }

  function getImageExtension(asset) {
    const mimeType = asset.mimeType?.toLowerCase();

    if (mimeType === "image/png") return "png";
    if (mimeType === "image/webp") return "webp";
    if (mimeType === "image/heic") return "heic";
    if (mimeType === "image/heif") return "heif";
    if (mimeType === "image/jpeg") return "jpeg";

    const extension = asset.fileName?.split(".").pop()?.toLowerCase();
    const allowed = ["jpg", "jpeg", "png", "webp", "heic", "heif"];

    return allowed.includes(extension) ? extension : "jpg";
  }

  function savePhoto(asset) {
    if (!PHOTO_DIRECTORY.exists) {
      PHOTO_DIRECTORY.create({
        intermediates: true,
        idempotent: true,
      });
    }

    const extension = getImageExtension(asset);
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
    const source = new File(asset.uri);
    const destination = new File(PHOTO_DIRECTORY, filename);

    source.copy(destination);

    console.log("Photo saved at:", destination.uri);

    return destination.uri;
  }

  async function saveEntry() {
    if (saving) return;

    if (!user?.uid) {
      Alert.alert("Login Required", "Please log in to save discoveries.");
      return;
    }

    if (!photo || !title.trim()) {
      Alert.alert(
        "Missing Information",
        "Please select a photo and enter a title.",
      );
      return;
    }

    setSaving(true);

    let savedPhotoUri = null;

    try {
      savedPhotoUri = savePhoto(photo);

      const newEntry = {
        title: title.trim(),
        description: description.trim(),
        image: savedPhotoUri,
        coordinates: locationEnabled ? coordinates : null,
        date: new Date().toISOString(),
      };

      const newId = await addDiscovery(user.uid, newEntry);

      setEntries((previous) => [{ ...newEntry, id: newId }, ...previous]);

      closeModal();
    } catch (error) {
      console.error(error);

      if (savedPhotoUri) {
        try {
          const file = new File(savedPhotoUri);

          if (file.exists) {
            file.delete();
          }
        } catch (cleanupError) {
          console.error(cleanupError);
        }
      }

      Alert.alert("Save Error", "Unable to save your discovery.");
    } finally {
      setSaving(false);
    }
  }

  function deleteEntry(id) {
    Alert.alert(
      "Delete Entry",
      "Are you sure you want to delete this journal entry?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              if (!user?.uid) return;

              const entry = entries.find((item) => item.id === id);

              await deleteDiscovery(user.uid, id);

              setEntries((previous) =>
                previous.filter((item) => item.id !== id),
              );

              setDetailsVisible(false);
              setSelectedEntry(null);

              if (entry?.image) {
                try {
                  const file = new File(entry.image);

                  if (file.exists) {
                    file.delete();
                  }
                } catch (fileError) {
                  console.error(fileError);
                }
              }
            } catch (error) {
              console.error(error);
              Alert.alert("Delete Error", "Unable to delete this entry.");
            }
          },
        },
      ],
    );
  }

  function openModal() {
    setPhoto(null);
    setTitle("");
    setDescription("");
    setLocationEnabled(false);
    setCoordinates(null);
    setModalVisible(true);
  }

  function closeModal() {
    setModalVisible(false);
    setPhoto(null);
    setTitle("");
    setDescription("");
    setLocationEnabled(false);
    setCoordinates(null);
  }

  function openDetails(entry) {
    setSelectedEntry(entry);
    setEditTitle(entry.title);
    setEditDescription(entry.description || "");
    setEditing(false);
    setDetailsVisible(true);
  }

  function closeDetails() {
    setDetailsVisible(false);
    setSelectedEntry(null);
    setEditing(false);
  }

  async function saveEdits() {
    if (!user?.uid || !selectedEntry || !editTitle.trim()) {
      Alert.alert("Missing Title", "Please enter a title for this discovery.");
      return;
    }

    try {
      const updates = {
        title: editTitle.trim(),
        description: editDescription.trim(),
      };

      await updateDiscovery(user.uid, selectedEntry.id, updates);

      const updatedEntry = {
        ...selectedEntry,
        ...updates,
      };

      setEntries((previous) =>
        previous.map((entry) =>
          entry.id === selectedEntry.id ? updatedEntry : entry,
        ),
      );

      setSelectedEntry(updatedEntry);
      setEditing(false);
    } catch (error) {
      console.error(error);
      Alert.alert("Save Error", "Unable to update this discovery.");
    }
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function formatCoordinates(location) {
    if (!location) return "Location not saved";

    return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
  }

  function renderEntry({ item }) {
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={1}
        onPress={() => openDetails(item)}
        onLongPress={() => deleteEntry(item.id)}
      >
        <Image source={{ uri: item.image }} style={styles.cardImage} />

        <View style={styles.cardContent}>
          <Text style={styles.cardDate}>{formatDate(item.date)}</Text>

          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>

          {item.coordinates ? (
            <View style={styles.cardCoordinates}>
              <Ionicons name="location-outline" size={13} color="#A66A49" />
              <Text style={styles.cardCoordinateText} numberOfLines={1}>
                {formatCoordinates(item.coordinates)}
              </Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <View style={styles.headingRow}>
          <Text style={styles.heading}>Discoveries</Text>
          <Text style={styles.username}>{username}</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#F47735"
          style={{ marginTop: 50 }}
        />
      ) : (
        <FlatList
          key="discoveries-grid"
          data={entries}
          keyExtractor={(item) => item.id}
          renderItem={renderEntry}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="images-outline" size={70} color="#E8B99A" />
              <Text style={styles.emptyTitle}>No discoveries yet.</Text>
              <Text style={styles.emptyText}>
                Tap the + button to capture your first memory.
              </Text>
            </View>
          }
        />
      )}

      <View style={styles.bottomNavigation}>
        <TouchableOpacity style={styles.navItem}>
          <Ionicons name="home" size={25} color="#F47735" />
          <Text style={styles.activeNavText}>Discoveries</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={openModal}>
          <View style={styles.navAddCircle}>
            <Ionicons name="add" size={27} color="#FFFFFF" />
          </View>
          <Text style={styles.navText}>Add</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={25} color="#777777" />
          <Text style={styles.navText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={modalVisible}
        animationType="none"
        onRequestClose={closeModal}
        presentationStyle="fullScreen"
      >
        <SafeAreaProvider>
          <SafeAreaView
            style={styles.modalContainer}
            edges={["left", "right", "bottom"]}
          >
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={closeModal} disabled={saving}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>

                <Text style={styles.modalTitle}>New Discovery</Text>

                <TouchableOpacity onPress={saveEntry} disabled={saving}>
                  <Text style={styles.saveText}>
                    {saving ? "Saving..." : "Save"}
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                contentContainerStyle={styles.form}
                keyboardShouldPersistTaps="handled"
              >
                {photo ? (
                  <Image
                    source={{ uri: photo.uri }}
                    style={styles.previewImage}
                  />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Ionicons name="camera-outline" size={55} color="#E8B99A" />
                    <Text style={styles.placeholderText}>Add a photograph</Text>
                  </View>
                )}

                <View style={styles.photoButtons}>
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={takePhoto}
                    disabled={saving}
                  >
                    <Ionicons name="camera-outline" size={22} color="#FFFFFF" />
                    <Text style={styles.photoButtonText}>Camera</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={choosePhoto}
                    disabled={saving}
                  >
                    <Ionicons name="images-outline" size={22} color="#FFFFFF" />
                    <Text style={styles.photoButtonText}>Library</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.locationToggle}>
                  <View style={styles.locationToggleText}>
                    <Text style={styles.label}>Add GPS Location</Text>

                    {coordinates ? (
                      <Text style={styles.locationCoordinates}>
                        {formatCoordinates(coordinates)}
                      </Text>
                    ) : null}
                  </View>

                  <Switch
                    value={locationEnabled}
                    onValueChange={toggleLocation}
                    trackColor={{
                      false: "#C18A6A",
                      true: "#F7B18B",
                    }}
                    thumbColor={locationEnabled ? "#F47735" : "#FFFFFF"}
                    ios_backgroundColor="#C18A6A"
                  />
                </View>

                <Text style={styles.label}>Title</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Give this discovery a title"
                  value={title}
                  onChangeText={setTitle}
                  maxLength={100}
                  editable={!saving}
                />

                <Text style={styles.label}>Description</Text>

                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Write about this moment..."
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  textAlignVertical="top"
                  editable={!saving}
                />
              </ScrollView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>

      <Modal
        visible={detailsVisible}
        animationType="none"
        onRequestClose={closeDetails}
        presentationStyle="fullScreen"
      >
        <SafeAreaView
          style={styles.detailsContainer}
          edges={["left", "right", "bottom"]}
        >
          <View style={styles.detailsHeader}>
            <TouchableOpacity onPress={closeDetails}>
              <Text style={styles.cancelText}>Back</Text>
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Discovery</Text>

            {editing ? (
              <TouchableOpacity onPress={saveEdits}>
                <Text style={styles.saveText}>Save</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => setEditing(true)}>
                <Text style={styles.saveText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>

          {selectedEntry ? (
            <ScrollView contentContainerStyle={styles.detailsContent}>
              <Image
                source={{ uri: selectedEntry.image }}
                style={styles.detailsImage}
                resizeMode="cover"
              />

              {editing ? (
                <>
                  <Text style={styles.label}>Title</Text>
                  <TextInput
                    style={styles.input}
                    value={editTitle}
                    onChangeText={setEditTitle}
                    maxLength={100}
                  />

                  <Text style={styles.label}>Description</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={editDescription}
                    onChangeText={setEditDescription}
                    multiline
                    textAlignVertical="top"
                  />
                </>
              ) : (
                <>
                  <Text style={styles.detailsDate}>
                    {formatDate(selectedEntry.date)}
                  </Text>

                  <Text style={styles.detailsTitle}>{selectedEntry.title}</Text>

                  <Text style={styles.detailsDescription}>
                    {selectedEntry.description || "No description added."}
                  </Text>
                </>
              )}

              <View style={styles.detailsLocation}>
                <Ionicons name="location-outline" size={22} color="#F47735" />

                <View style={{ flex: 1 }}>
                  <Text style={styles.detailsLocationTitle}>
                    GPS Coordinates
                  </Text>

                  <Text style={styles.detailsLocationText}>
                    {formatCoordinates(selectedEntry.coordinates)}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteEntry(selectedEntry.id)}
              >
                <Ionicons name="trash-outline" size={19} color="#FFFFFF" />
                <Text style={styles.deleteButtonText}>Delete Discovery</Text>
              </TouchableOpacity>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffead3",
  },

  header: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
  },

  headingRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
  },

  heading: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#E96F32",
  },

  username: {
    fontSize: 15,
    color: "#A66A49",
  },

  list: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 25,
    flexGrow: 1,
  },

  row: {
    justifyContent: "space-between",
  },

  card: {
    width: "48.5%",
    backgroundColor: "#fff7ec",
    borderRadius: 15,
    overflow: "hidden",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#F3D5BD",
    elevation: 2,
    shadowColor: "#000000",
    shadowOpacity: 0.07,
    shadowRadius: 5,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  cardImage: {
    width: "100%",
    height: 140,
  },

  cardContent: {
    padding: 12,
  },

  cardDate: {
    fontSize: 13,
    color: "#B17D60",
    marginBottom: 5,
  },

  cardTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#663C27",
    marginBottom: 3,
  },

  cardCoordinates: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 3,
    marginBottom: 4,
  },

  cardCoordinateText: {
    flex: 1,
    fontSize: 10,
    color: "#A66A49",
  },

  cardDescription: {
    fontSize: 14,
    color: "#805B47",
    lineHeight: 20,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
    paddingTop: 100,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#A65C34",
    marginTop: 20,
  },

  emptyText: {
    fontSize: 14,
    color: "#A8795E",
    textAlign: "center",
    lineHeight: 22,
    marginTop: 8,
  },

  bottomNavigation: {
    height: 75,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#fff7ec",
    borderTopWidth: 1,
    borderTopColor: "#F3D5BD",
    paddingHorizontal: 10,
  },

  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },

  navAddCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F47735",
    justifyContent: "center",
    alignItems: "center",
  },

  activeNavText: {
    color: "#E96F32",
    fontSize: 13,
    fontWeight: "700",
  },

  navText: {
    color: "#97745E",
    fontSize: 13,
  },

  modalContainer: {
    flex: 1,
    backgroundColor: "#ffead3",
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: "#fff7ec",
    borderBottomWidth: 1,
    borderBottomColor: "#F3D5BD",
  },

  modalTitle: {
    marginTop: 80,
    fontSize: 18,
    fontWeight: "bold",
    color: "#A65C34",
  },

  cancelText: {
    marginTop: 80,
    fontSize: 16,
    color: "#A8795E",
  },

  saveText: {
    marginTop: 80,
    fontSize: 16,
    fontWeight: "bold",
    color: "#E96F32",
  },

  form: {
    padding: 20,
    paddingBottom: 50,
  },

  photoPlaceholder: {
    height: 230,
    borderRadius: 14,
    backgroundColor: "#fff7ec",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#E8B99A",
  },

  placeholderText: {
    color: "#B17D60",
    marginTop: 12,
    fontSize: 15,
  },

  previewImage: {
    width: "100%",
    height: 230,
    borderRadius: 14,
  },

  photoButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
    marginBottom: 22,
  },

  photoButton: {
    flex: 1,
    backgroundColor: "#F47735",
    paddingVertical: 14,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  photoButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },

  locationToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff7ec",
    borderWidth: 1,
    borderColor: "#F3D5BD",
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
  },

  locationToggleText: {
    flex: 1,
    paddingRight: 12,
  },

  locationCoordinates: {
    color: "#A65C34",
    fontSize: 12,
    marginTop: 6,
  },

  label: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#A65C34",
    marginBottom: 8,
  },

  input: {
    backgroundColor: "#fff7ec",
    borderWidth: 1,
    borderColor: "#E8CDB9",
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    marginBottom: 22,
    color: "#663C27",
  },

  textArea: {
    height: 140,
    paddingTop: 14,
  },

  detailsContainer: {
    flex: 1,
    backgroundColor: "#ffead3",
  },

  detailsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: "#fff7ec",
    borderBottomWidth: 1,
    borderBottomColor: "#F3D5BD",
  },

  detailsContent: {
    padding: 20,
    paddingBottom: 45,
  },

  detailsImage: {
    width: "100%",
    height: 280,
    borderRadius: 14,
    marginBottom: 20,
  },

  detailsDate: {
    fontSize: 13,
    color: "#B17D60",
    marginBottom: 7,
  },

  detailsTitle: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#663C27",
    marginBottom: 12,
  },

  detailsDescription: {
    fontSize: 16,
    color: "#805B47",
    lineHeight: 24,
    marginBottom: 22,
  },

  detailsLocation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff7ec",
    borderWidth: 1,
    borderColor: "#F3D5BD",
    borderRadius: 12,
    padding: 15,
    marginTop: 5,
    marginBottom: 25,
  },

  detailsLocationTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#A65C34",
    marginBottom: 4,
  },

  detailsLocationText: {
    fontSize: 13,
    color: "#805B47",
  },

  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#D95D45",
    padding: 15,
    borderRadius: 10,
  },

  deleteButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
});
