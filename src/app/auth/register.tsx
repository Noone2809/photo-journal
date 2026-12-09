import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { registerUser } from "../../services/auth";

export default function RegisterScreen() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert("Missing Information", "Please complete all fields.");
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        "Password Too Short",
        "Your password must contain at least 6 characters.",
      );
      return;
    }

    try {
      setLoading(true);
      await registerUser(email, password);
      router.replace("/");
    } catch (error: any) {
      let message = "Unable to create your account. Please try again.";

      if (error.code === "auth/email-already-in-use") {
        message = "An account already exists with this email.";
      } else if (error.code === "auth/invalid-email") {
        message = "Please enter a valid email address.";
      } else if (error.code === "auth/weak-password") {
        message = "Please choose a stronger password.";
      }

      Alert.alert("Registration Failed", message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Text style={styles.heading}>Create Account</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Name"
            placeholderTextColor="#777777"
            value={name}
            onChangeText={setName}
          />

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#777777"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#777777"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Pressable
            style={[styles.registerButton, loading && styles.disabledButton]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff7ec" />
            ) : (
              <Text style={styles.registerText}>Create Account</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.loginButton}
            onPress={() => router.push("/auth/login")}
          >
            <Text style={styles.loginText}>or Sign in</Text>
          </Pressable>
        </View>
      </View>

      <Image
        source={require("../../../assets/images/Layered Orange Wave Banner.png")}
        style={styles.waveImage}
        resizeMode="stretch"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffead3",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 34,
    paddingBottom: 120,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 45,
  },
  heading: {
    color: "#E96F32",
    fontSize: 32,
    fontWeight: "bold",
  },
  form: {
    width: "100%",
  },
  input: {
    height: 61,
    borderWidth: 1,
    borderColor: "#D7D7D2",
    borderRadius: 16,
    paddingHorizontal: 18,
    marginBottom: 16,
    backgroundColor: "#fff7ec",
    fontSize: 18,
    color: "#333333",
  },
  registerButton: {
    height: 62,
    backgroundColor: "#F47735",
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 22,
  },
  disabledButton: {
    opacity: 0.7,
  },
  registerText: {
    color: "#fff7ec",
    fontSize: 21,
    fontWeight: "700",
  },
  loginButton: {
    alignItems: "center",
    marginTop: 27,
  },
  loginText: {
    color: "#E96F32",
    fontSize: 18,
    fontWeight: "700",
  },
  waveImage: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: "100%",
    height: 200,
  },
});
