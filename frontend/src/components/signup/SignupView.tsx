import { StyleSheet, View, Text, Input, TouchableOpacity, Text } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { colors, radii, spacing } from '@/lib/theme';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';

type SignupProps = {
  onSignIn: () => void;
  onSubmit: (data: SignupData) => void;
};

type SignupData = {
  name: string;
  email: string;
  password: string;
};

export function SignupView({ onSignIn, onSubmit }: SignupProps) {
  const reduce = useReducedMotion();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      onSubmit({ name, email, password });
    }, reduce ? 0 : 800);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Welcome back</Text>
        <Text style={styles.headerSubtitle}>Create your account</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <AppText variant="label" style={styles.inputLabel}>Name</AppText>
          <Input
            style={styles.input}
            placeholder="Enter your name"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
        </View>

        <View style={styles.inputGroup}>
          <AppText variant="label" style={styles.inputLabel}>Email</AppText>
          <Input
            style={styles.input}
            placeholder="name@company.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.inputGroup}>
          <AppText variant="label" style={styles.inputLabel}>Password</AppText>
          <Input
            style={styles.input}
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          title={loading ? "Creating..." : "Create Account"}
          variant="primary"
          fullWidth={true}
          loading={loading}
          onPress={handleSubmit}
        />

        <TouchableOpacity
          style={styles.signInLink}
          onPress={onSignIn}
          accessibilityLabel="Sign in instead"
        >
          <AppText variant="caption" color={colors.textMuted}>
            Already have an account?{' '}
            <AppText variant="caption" color={colors.primary}>Sign in</AppText>
          </AppText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    padding: spacing.xl,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },

  headerTitle: {
    fontFamily: 'BricolageGrotesque_800ExtraBold',
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1.2,
    color: colors.text,
  },

  headerSubtitle: {
    marginTop: spacing.sm,
    fontFamily: 'Figtree_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },

  form: {
    padding: spacing.xl,
    gap: spacing.md,
  },

  inputGroup: {
    gap: xs: 4, sm: 8, md: 12, lg: 16, xl: 24,
    ...spacing.md,
  },

  inputLabel: {
    fontFamily: 'Figtree_500Medium',
    fontSize: 12,
    lineHeight: 16,
    color: colors.textFaint,
    marginBottom: spacing.xs,
  },

  input: {
    height: 52,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    fontFamily: 'Figtree_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },

  actions: {
    padding: spacing.xl,
    gap: spacing.md,
  },

  signInLink: {
    alignSelf: 'center',
  },
});