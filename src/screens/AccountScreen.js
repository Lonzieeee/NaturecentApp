import { ScrollView, Text } from 'react-native';
import { AnimatedCard } from '../components/AnimatedCard';
import { sharedStyles } from '../theme/sharedStyles';

export function AccountScreen() {
  return (
    <ScrollView contentContainerStyle={sharedStyles.scrollContent} showsVerticalScrollIndicator={false}>
      <AnimatedCard index={0} style={sharedStyles.card}>
        <Text style={sharedStyles.sectionTitle}>My Account</Text>
        <Text style={sharedStyles.bodyText}>Grace N.</Text>
        <Text style={sharedStyles.bodyText}>grace@example.com</Text>
      </AnimatedCard>
      <AnimatedCard index={1} style={sharedStyles.card}>
        <Text style={sharedStyles.sectionTitle}>Support</Text>
        <Text style={sharedStyles.bodyText}>WhatsApp: +254 783 889 347</Text>
        <Text style={sharedStyles.bodyText}>Email: info@naturecent.com</Text>
      </AnimatedCard>
      <AnimatedCard index={2} style={sharedStyles.card}>
        <Text style={sharedStyles.sectionTitle}>Sourcing & Sustainability</Text>
        <Text style={sharedStyles.bodyText}>
          We prioritize traceable sourcing and gentle ingredients selected for skin compatibility.
        </Text>
      </AnimatedCard>
    </ScrollView>
  );
}

