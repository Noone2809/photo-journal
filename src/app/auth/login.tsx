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
import { loginUser } from "../../services/auth";

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert("Missing Information", "Enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      await loginUser(email, password);
      router.replace("/");
    } catch (error: any) {
      let message = "Unable to sign in. Please try again.";

      if (error.code === "auth/invalid-credential") {
        message = "Incorrect email or password.";
      } else if (error.code === "auth/user-not-found") {
        message = "No account was found with this email.";
      } else if (error.code === "auth/invalid-email") {
        message = "Please enter a valid email address.";
      } else if (error.code === "auth/too-many-requests") {
        message = "Too many attempts. Please try again later.";
      }

      Alert.alert("Login Failed", message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Text style={styles.logo}>Photo Journal</Text>
          <View style={styles.logoLine} />
        </View>

        <View style={styles.form}>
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
            style={[styles.loginButton, loading && styles.disabledButton]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff7ec" />
            ) : (
              <Text style={styles.loginText}>Sign in</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.signupButton}
            onPress={() => router.push("/auth/register")}
          >
            <Text style={styles.signupText}>Create an account</Text>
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
    marginBottom: 55,
  },
  logo: {
    color: "#E96F32",
    fontSize: 39,
    fontWeight: "bold",
  },
  logoLine: {
    width: 180,
    height: 4,
    backgroundColor: "#F47735",
    borderRadius: 5,
    marginTop: 10,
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
  loginButton: {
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
  loginText: {
    color: "#fff7ec",
    fontSize: 21,
    fontWeight: "700",
  },
  signupButton: {
    alignItems: "center",
    marginTop: 27,
  },
  signupText: {
    color: "#E96F32",
    fontSize: 19,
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
