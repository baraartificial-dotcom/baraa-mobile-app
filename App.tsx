import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';
import AdminDashboard from './src/screens/AdminDashboard';

type Appartement = {
  id: string;
  nom: string;
  type: string | null;
  quartier: string | null;
  adresse: string | null;
  localisation: string | null;
  description: string | null;
  prix_nuit: number | null;
  capacite: number | null;
  nombre_chambres: number | null;
  nombre_salles_bain: number | null;
  image_url: string | null;
  disponible: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type Tab = 'Accueil' | 'Compte' | 'Administration';

const ADMIN_ID = 'f711c5aa-8f0f-4f39-8abf-21ff8842d9fa';
const gold = '#C9A45C';
const dark = '#101010';

const formatCfa = (value: number | null) =>
  `${Number(value ?? 0).toLocaleString('fr-FR')} F CFA`;

const BaraaMenu = () => {
  const menuItems = [
    { label: 'Hébergement', icon: 'bed-outline' },
    { label: 'Hôtel', icon: 'business-outline' },
    { label: 'Résidence Confort', icon: 'home-outline' },
    { label: 'Service Professionnel', icon: 'briefcase-outline' },
  ] as const;

  return (
    <View style={menuStyles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={menuStyles.container}
      >
        {menuItems.map((item, index) => (
          <View key={item.label} style={menuStyles.item}>
            <Ionicons
              name={item.icon}
              size={32}
              color="#FFFFFF"
            />
            <Text style={menuStyles.label}>
              {item.label}
            </Text>
            {index < menuItems.length - 1 && (
              <View style={menuStyles.separator} />
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const menuStyles = StyleSheet.create({
  wrapper: {
    marginHorizontal: 20,
    marginTop: 22,
    marginBottom: 18,
    backgroundColor: '#061D49',
    borderRadius: 22,
    overflow: 'hidden',
  },
  container: {
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  item: {
    width: 135,
    minHeight: 112,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
    position: 'relative',
  },
  label: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 10,
  },
  separator: {
    position: 'absolute',
    right: 0,
    top: 18,
    bottom: 18,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
});

export default function App() {

  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(true);
  const [loadingApartments, setLoadingApartments] = useState(false);
  const [items, setItems] = useState<Appartement[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<Appartement | null>(null);
  const [tab, setTab] = useState<Tab>('Accueil');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [signup, setSignup] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const isAdmin = session?.user.id === ADMIN_ID;
const filteredItems = items.filter((item) => {
  const query = searchQuery.trim().toLowerCase();

  if (!query) return true;

  return [
    item.nom,
    item.type,
    item.quartier,
    item.adresse,
    item.localisation,
  ]
    .filter(Boolean)
    .some((value) => value!.toLowerCase().includes(query));
});
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        Alert.alert('Session', error.message);
      }

      setSession(data.session);
      setBusy(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);

      if (!nextSession) {
        setTab('Compte');
        setSelected(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const loadApartments = useCallback(async () => {
    setLoadingApartments(true);

    const { data, error } = await supabase
      .from('Appartement')
      .select(
        'id, nom, type, quartier, adresse, localisation, description, prix_nuit, capacite, nombre_chambres, nombre_salles_bain, image_url, disponible, created_at, updated_at'
      )
      .eq('disponible', true)
      .order('created_at', { ascending: false });

    if (error) {
      Alert.alert(
        'Catalogue BARA’A',
        `Impossible de charger les appartements : ${error.message}`
      );
      setItems([]);
    } else {
      setItems((data ?? []) as Appartement[]);
    }

    setLoadingApartments(false);
  }, [session]);

  useEffect(() => {
    loadApartments();
  }, [loadApartments, session]);

async function authenticate() {
    const cleanPhone = phone.trim();

    if (!cleanPhone) {
      Alert.alert('Compte', 'Saisis ton numéro de téléphone.');
      return;
    }

    if (signup && !fullName.trim()) {
      Alert.alert('Compte', 'Saisis ton nom complet.');
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      phone: cleanPhone,
      options: {
        shouldCreateUser: signup,
        data: signup ? { full_name: fullName.trim() } : undefined,
      },
    });

    if (error) {
      Alert.alert('Erreur SMS', error.message);
      return;
    }

    setOtpSent(true);
    Alert.alert('Code demandé', 'Un code SMS à 6 chiffres a été demandé.');
  }

  async function verifyOtp() {
    const cleanOtp = otp.trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      Alert.alert('Code incorrect', 'Saisis les 6 chiffres reçus par SMS.');
      return;
    }

    const { data, error } = await supabase.auth.verifyOtp({
      phone: phone.trim(),
      token: cleanOtp,
      type: 'sms',
    });

    if (error) {
      Alert.alert('Vérification échouée', error.message);
      return;
    }

    setOtp('');
    setOtpSent(false);
    setSession(data.session);
    Alert.alert('Compte vérifié', 'Bienvenue chez BARA’A !');
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      Alert.alert('Déconnexion', error.message);
    } else {
      setTab('Compte');
      setSelected(null);
    }
  }

 if (busy) {
  return (
    <SafeAreaView style={styles.center}>
      <StatusBar style="light" />

      <Text style={styles.logo}>BARA’A</Text>

      <Text style={styles.tag}>
        CONFORT · SÉCURITÉ · SÉRÉNITÉ
      </Text>

      <ActivityIndicator
        color={gold}
        size="large"
        style={{ marginTop: 35 }}
      />

      <Text
        style={{
          color: '#FFFFFF',
          fontSize: 14,
          marginTop: 16,
          fontWeight: '600',
        }}
      >
        Préparation de votre espace…
      </Text>
    </SafeAreaView>
  );
}

  if (tab === 'Administration' && session && isAdmin) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar style="light" />
        <AdminDashboard
          session={session}
          onBack={() => setTab('Accueil')}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />

      <View style={styles.header}>

<Text
  style={{
    color: '#101B3A',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
    marginBottom: 24,
  }}
>
  B A R A ‘ A
</Text>

<Text
  style={{
    color: '#101B3A',
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  }}
>
  Bienvenue dans votre maison
</Text>

<Text
  style={{
    color: '#C18A16',
    fontSize: 20,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 10,
  }}
>
  Votre confort, notre priorité
</Text>

<Text
  style={{
    color: '#101B3A',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 18,
    letterSpacing: 1,
  }}
>
  Confort  •  Sécurité  •  Sérénité
</Text>

      </View>

      {selected ? (
        <ScrollView contentContainerStyle={styles.pad}>
          <TouchableOpacity onPress={() => setSelected(null)}>
            <Text style={styles.link}>‹ Retour au catalogue</Text>
          </TouchableOpacity>

          {selected.image_url ? (
            <Image
              source={{ uri: selected.image_url }}
              style={styles.hero}
            />
          ) : (
            <View style={[styles.hero, styles.placeholder]}>
              <Text style={styles.logo}>BARA’A</Text>
            </View>
          )}

          <Text style={styles.title}>{selected.nom}</Text>

          <Text style={styles.muted}>
            {[selected.quartier, selected.type]
              .filter(Boolean)
              .join(' · ') || 'Bamako'}
          </Text>

          <Text style={styles.body}>
            {selected.description ||
              'Appartement meublé proposé par BARA’A.'}
          </Text>

          <Text style={styles.price}>
            {formatCfa(selected.prix_nuit)} / nuit
          </Text>

          <Text style={styles.muted}>
            Capacité : {selected.capacite ?? '—'} personne(s)
          </Text>

          <Text style={styles.muted}>
            Chambres : {selected.nombre_chambres ?? '—'} ·
            Salles de bain : {selected.nombre_salles_bain ?? '—'}
          </Text>

          {!!selected.adresse && (
            <Text style={styles.muted}>
              Adresse : {selected.adresse}
            </Text>
          )}

          {!!selected.localisation && (
            <Text style={styles.muted}>
              Localisation : {selected.localisation}
            </Text>
          )}

          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>Réservation</Text>
            <Text style={styles.muted}>
              La consultation du catalogue est connectée à Supabase.
              L'envoi des demandes sera finalisé après vérification
              des colonnes exactes de la table reservations.
            </Text>

            {!session && (
              <Text style={styles.link}>
                Connecte-toi dans l'onglet Compte pour accéder à ton
                espace client.
              </Text>
            )}
          </View>
        </ScrollView>
      ) : tab === 'Accueil' ? (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.pad}
          onRefresh={loadApartments}
          refreshing={loadingApartments}
          ListHeaderComponent={
            <>
            <TextInput
  value={searchQuery}
  onChangeText={setSearchQuery}
  placeholder="Rechercher un logement ou un quartier..."
  placeholderTextColor="#888"
  style={{
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 14,
    padding: 16,
    marginTop: 20,
    marginBottom: 20,
    fontSize: 14,
    color: '#101010',
  }}
/>
              <Text style={styles.title}>Nos appartements</Text>
              <Text style={styles.muted}>
                Découvrez nos logements meublés à Bamako.
              </Text>
            </>
          }
          ListEmptyComponent={
            <Text style={styles.muted}>
              {loadingApartments
                ? 'Chargement du catalogue…'
                : session
                  ? 'Aucun appartement disponible pour le moment.'
                  : 'Connectez-vous pour consulter les appartements.'}
            </Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => setSelected(item)}
            >
              {item.image_url ? (
                <Image
                  source={{ uri: item.image_url }}
                  style={styles.photo}
                />
              ) : (
                <View style={[styles.photo, styles.placeholder]}>
                  <Text style={styles.logo}>BARA’A</Text>
                </View>
              )}

              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.nom}</Text>

                <Text style={styles.muted}>
                  {[item.quartier, item.type]
                    .filter(Boolean)
                    .join(' · ') || 'Bamako'}
                </Text>

                <Text style={styles.price}>
                  {formatCfa(item.prix_nuit)} / nuit
                </Text>

                <Text style={styles.link}>Voir les détails →</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.pad}>
          <Text style={styles.title}>Mon compte</Text>

          {session ? (
            <>
              <Text style={styles.muted}>{session.user.email}</Text>

              {isAdmin && (
                <View style={styles.notice}>
                  <Text style={styles.noticeTitle}>
                    Administrateur BARA’A
                  </Text>
                  <Text style={styles.muted}>
                    Ton compte dispose de l'accès à l'espace
                    administration de l'application.
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.button}
                onPress={logout}
              >
                <Text style={styles.buttonText}>
                  Se déconnecter
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {signup && (
                <TextInput
                  style={styles.input}
                  placeholder="Nom complet"
                  value={fullName}
                  onChangeText={setFullName}
                />
              )}

              <TextInput
                style={styles.input}
                placeholder="Numéro de telephone"
                autoCapitalize="none"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />

  {otpSent ? (
    <>
      <TextInput
        style={styles.input}
        placeholder="Code SMS à 6 chiffres"
        keyboardType="number-pad"
        maxLength={6}
        value={otp}
        onChangeText={setOtp}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={verifyOtp}
      >
        <Text style={styles.buttonText}>
          Vérifier le code
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => {
        setOtp('');
        setOtpSent(false);
      }}>
        <Text style={styles.link}>Retour</Text>
      </TouchableOpacity>
    </>
  ) : (
    <TouchableOpacity
      style={styles.button}
      onPress={authenticate}
    >
      <Text style={styles.buttonText}>
        {signup ? 'Créer mon compte' : 'Recevoir mon code SMS'}
      </Text>
    </TouchableOpacity>
  )}

              <TouchableOpacity onPress={() => setSignup(!signup)}>
                <Text style={styles.link}>
                  {signup
                    ? 'J’ai déjà un compte'
                    : 'Créer un compte client'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      )}

      {!selected && (
        <View style={styles.nav}>
          {(
            isAdmin
              ? (['Accueil', 'Compte', 'Administration'] as Tab[])
              : (['Accueil', 'Compte'] as Tab[])
          ).map((name) => (
            <TouchableOpacity
              key={name}
              onPress={() => setTab(name)}
            >
              <Text
                style={[
                  styles.navText,
                  tab === name && styles.navActive,
                ]}
              >
                {name === 'Administration' ? 'Admin' : name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F7F5F0',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: dark,
  },
    header: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 25,
    paddingHorizontal: 15,
    borderBottomWidth: 0,
borderBottomColor: '#C9A45C',
  },
  logo: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 2,
    color: '#101B3A',
    textAlign: 'center',
  },
  tag: {
    fontSize: 13,
    color: '#101B3A',
    letterSpacing: 1,
    marginTop: 18,
    textAlign: 'center',
  },
    brandName: {
    color: '#101828',
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 3,
    textAlign: 'center',
  },

  architectureMark: {
    height: 112,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },

  markSideLight: {
    width: 19,
    height: 55,
    backgroundColor: '#D9DDE5',
    transform: [{ skewY: '-12deg' }],
    marginHorizontal: 1,
  },

  markSideDark: {
    width: 29,
    height: 76,
    backgroundColor: '#101010',
    transform: [{ skewY: '-12deg' }],
    marginHorizontal: 1,
  },

  markMainLight: {
    width: 23,
    height: 76,
    backgroundColor: '#D9DDE5',
    transform: [{ skewY: '-12deg' }],
    marginHorizontal: 1,
  },

  markMainDark: {
    width: 38,
    height: 105,
    backgroundColor: '#101010',
    transform: [{ skewY: '-12deg' }],
    marginHorizontal: 1,
  },

  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },

  homeSymbol: {
    color: '#C9A45C',
    fontSize: 27,
    fontWeight: '900',
    marginRight: 7,
  },

  welcomeText: {
    color: '#101828',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    flexShrink: 1,
  },

  priorityText: {
    color: '#B8860B',
    fontSize: 19,
    fontWeight: '700',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 12,
  },
  pad: {
    padding: 16,
    paddingBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: dark,
    marginVertical: 8,
  },
  muted: {
    color: '#777',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    marginTop: 12,
    color: '#333',
  },
  price: {
    color: '#8A682B',
    fontWeight: '800',
    fontSize: 16,
    marginTop: 9,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#E8E1D4',
  },
  photo: {
    height: 185,
    width: '100%',
    backgroundColor: '#ddd',
  },
  hero: {
    height: 245,
    width: '100%',
    borderRadius: 14,
    marginTop: 12,
  },
  placeholder: {
    backgroundColor: dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    padding: 14,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: dark,
  },
  link: {
    color: '#8A682B',
    fontWeight: '800',
    marginTop: 10,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 13,
    marginTop: 10,
  },
  button: {
    backgroundColor: dark,
    padding: 15,
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 14,
  },
  buttonText: {
    color: gold,
    fontWeight: '900',
  },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    backgroundColor: dark,
  },
  navText: {
    color: '#eee',
    fontWeight: '700',
  },
  navActive: {
    color: gold,
  },
  notice: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#E8E1D4',
  },
  noticeTitle: {
    color: dark,
    fontWeight: '800',
    fontSize: 17,
  },
});
