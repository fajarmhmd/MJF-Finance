import React, { useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

const { width, height } = Dimensions.get("window");

// DAFTAR ROUTE WAJIB SAMA DENGAN NAVIGATOR
type RootStackParamList = {
  Home: undefined;
  InputProject: undefined;
  SuccessInput: undefined;
};

type SuccessInputNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  "SuccessInput"
>;

const SuccessInputScreen: React.FC = () => {
  const navigation = useNavigation<SuccessInputNavigationProp>();

  // otomatis pop ke home setelah 2.5 detik
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace("Home");
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#4facfe", "#00f2fe"]}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Ionicons name="checkmark-circle" size={120} color="#fff" />
        <Text style={styles.title}>Berhasil!</Text>
        <Text style={styles.subtitle}>
          Data berhasil disimpan ke dalam sistem
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.replace("Home")}
        >
          <LinearGradient
            colors={["#6C56F0", "#5C75F0", "#469FEF"]}
            style={styles.buttonGradient}
          >
            <Text style={styles.buttonText}>Kembali ke Home</Text>
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
};

// Styling
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  title: {
    marginTop: 20,
    fontSize: 32,
    color: "#fff",
    fontWeight: "bold",
  },
  subtitle: {
    color: "#fff",
    marginTop: 10,
    fontSize: 16,
    textAlign: "center",
    width: "80%",
  },
  button: {
    marginTop: 40,
    width: width * 0.6,
    borderRadius: 30,
    overflow: "hidden",
  },
  buttonGradient: {
    paddingVertical: 12,
    borderRadius: 30,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});

export default SuccessInputScreen;
