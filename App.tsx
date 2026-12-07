import './global.css';
import './src/lib/alertWeb';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Animated,
  Platform,
  View,
} from 'react-native';
import Text from './src/components/Text';
import { NavigationContainer, LinkingOptions } from '@react-navigation/native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { cssInterop } from 'nativewind';
import { createBottomTabNavigator, BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  Archivo_400Regular,
  Archivo_400Regular_Italic,
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
} from '@expo-google-fonts/archivo';

// A fonte padrão (Archivo) entra pelo `Text` do app (src/components/Text.tsx):
// `Text.defaultProps` não funciona mais no RN e o texto sem classe cairia no
// Roboto do sistema.

SplashScreen.preventAutoHideAsync().catch(() => {});

// O SafeAreaView do `react-native` só afasta do notch no iOS — no Android é
// no-op, então todo cabeçalho colidia com a barra de status. Este (de
// safe-area-context) respeita o inset dos dois; `cssInterop` é o que faz o
// `className` do NativeWind chegar nele, já que não é um componente do RN.
cssInterop(SafeAreaView, { className: 'style' });
// Idem para o Animated.View: no site as classes dele (absolute, z-*, bottom-*) não
// chegavam, e o detalhe da peça, o toast e os selos do feed saíam do lugar.
cssInterop(Animated.View, { className: 'style' });

// --- Telas de Usuário ---
import LoginScreen from './src/screens/LoginScreen';
import FeedScreen from './src/screens/FeedScreen';
import SearchScreen from './src/screens/SearchScreen';
import WishlistScreen from './src/screens/WishlistScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import CarrinhoScreen from './src/screens/CarrinhoScreen';
import CheckoutScreen from './src/screens/CheckoutScreen';
import PedidoScreen from './src/screens/PedidoScreen';
import RegisterUserScreen from './src/screens/RegisterUserScreen';
import ConfirmEmailScreen from './src/screens/ConfirmEmailScreen';
import CreateStoreScreen from './src/screens/CreateStoreScreen';
import StoreDetailScreen from './src/screens/StoreDetailScreen';
import BodyProfileScreen from './src/screens/BodyProfileScreen';
import EditStoreScreen from './src/screens/EditStoreScreen';
import SellerDocumentScreen from './src/screens/SellerDocumentScreen';
import ComingSoonScreen from './src/screens/ComingSoonScreen';

// --- Telas de Empresa ---
import RegisterCompanyScreen from './src/screens/RegisterCompanyScreen';
import CompanyDashboardScreen from './src/screens/CompanyDashboardScreen'; // Dashboard principal
import AddProductScreen from './src/screens/AddProductScreen';
import ImportProductsScreen from './src/screens/ImportProductsScreen';
import CompanyCatalogScreen from './src/screens/CompanyCatalogScreen';
import CompanyInsightsScreen from './src/screens/CompanyInsightsScreen';
import CompanyProfileScreen from './src/screens/CompanyProfileScreen';
import VendasScreen from './src/screens/VendasScreen';
import HistoricoEstoqueScreen from './src/screens/HistoricoEstoqueScreen';
import AdminScreen from './src/screens/AdminScreen';

import { UserTabParamList, BusinessTabParamList } from './src/types';
import { colors } from './src/theme/colors';
import CatalogTabBar from './src/components/CatalogTabBar';
import { supabase } from './src/lib/supabase';
import api, { aquecerServidor } from './src/lib/api';
import { resetProfile } from './src/utils/algorithm';
import { definirTela, iniciarLogger, registrarErro } from './src/lib/logger';
import ErrorBoundary from './src/components/ErrorBoundary';
import ExcluirContaScreen from './src/screens/ExcluirContaScreen';
import PecaScreen from './src/screens/PecaScreen';
import SiteShell, { ColunaDaPagina, comLogin } from './src/components/web/SiteShell';
import { navigationRef } from './src/lib/navegacao';
import { ProfileResponse } from './src/types/api';

// Captura global de exceções e promises rejeitadas (ver src/lib/logger.ts).
iniciarLogger();
// Acorda o servidor (Render grátis dorme) enquanto a pessoa ainda está no login.
aquecerServidor();

const EH_WEB = Platform.OS === 'web';

/**
 * Endereços do SITE (no app não há URL, então só vale na web). Cada tela tem o
 * seu: dá para compartilhar, favoritar e voltar com o navegador. Telas que
 * dependem de dados passados na navegação (editar loja, confirmar e-mail,
 * "em breve") ficam de fora: não funcionariam abertas por endereço.
 */
const linking: LinkingOptions<any> = {
  prefixes: [],
  enabled: EH_WEB,
  config: {
    screens: {
      MainUser: {
        path: '',
        screens: { Feed: '', Buscar: 'busca', Salvos: 'salvos', Perfil: 'conta' },
      },
      Peca: 'peca/:id',
      StoreDetail: 'loja/:sellerId',
      Carrinho: 'carrinho',
      Checkout: 'finalizar',
      Pedidos: 'pedidos',
      Login: 'entrar',
      RegisterUser: 'cadastro',
      RegisterCompany: 'cadastro-loja',
      CreateStore: 'criar-loja',
      BodyProfile: 'medidas',
      SellerDocument: 'documento',
      ExcluirConta: 'excluir-conta',
      MainBusiness: {
        path: 'painel',
        screens: { Dashboard: '', Catalogo: 'estoque', Insights: 'insights', Perfil: 'marca' },
      },
      AddProduct: 'painel/nova-peca',
      ImportProducts: 'painel/importar',
      Vendas: 'painel/vendas',
      HistoricoEstoque: 'painel/historico',
      Admin: 'admin',
    },
  },
};

type RotaInicial = 'Login' | 'MainUser' | 'MainBusiness';
/** Último painel aberto (usuário ou loja) — só atalho de navegação ao reabrir o
 *  app; quem autoriza é sempre o servidor. */
const PAPEL_KEY = 'lookly_ultimo_painel';

/**
 * Sessão persistida → entra direto no painel certo, sem pedir login de novo.
 * Com sessão e sem painel lembrado, pergunta ao servidor (`is_seller`). Qualquer
 * falha cai no Login: é o caminho seguro.
 */
async function resolverRotaInicial(): Promise<RotaInicial> {
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return 'Login';
    const lembrado = await AsyncStorage.getItem(PAPEL_KEY);
    if (lembrado === 'MainUser' || lembrado === 'MainBusiness') return lembrado;
    const { data: perfil } = await api.get<ProfileResponse>('/profiles/me');
    return perfil.is_seller ? 'MainBusiness' : 'MainUser';
  } catch (e) {
    registrarErro(e, { origem: 'js', nivel: 'warn', contexto: { etapa: 'rota_inicial' } });
    return 'Login';
  }
}

const UserTab = createBottomTabNavigator<UserTabParamList>();
const BusinessTab = createBottomTabNavigator<BusinessTabParamList>();
const Stack = createNativeStackNavigator();

// ─── Componente de Ícone Personalizado ────────────────────────────────────────

type GlifoAba = keyof typeof MaterialCommunityIcons.glyphMap;

interface TabIconProps {
  /** Glifo da aba ativa e o da inativa (contorno, quando existe). */
  glifo: { ativo: GlifoAba; inativo: GlifoAba };
  label: string;
  focused: boolean;
}

// Ícones do MaterialCommunityIcons (já embutido no @expo/vector-icons, sem
// dependência nativa nova), um por aba, com par cheio/contorno.
//
// Barra de navegação do Material (3–5 destinos, rótulo sempre visível), SÓ NO
// APP: o item ativo fica em preto e negrito; a tarja vinho que desliza até a
// aba tocada vive em CatalogTabBar. Fica embaixo, onde o polegar alcança; não é
// flutuante, então não cobre o conteúdo das telas. No site não há barra de
// abas: a navegação é o cabeçalho (src/components/web).
const TabIcon: React.FC<TabIconProps> = ({ glifo, label, focused }) => (
  <View className="items-center justify-center gap-1 w-20">
    <MaterialCommunityIcons
      name={focused ? glifo.ativo : glifo.inativo}
      size={28}
      color={focused ? colors.ink.DEFAULT : colors.ink[4]}
    />
    <Text className={`text-xs ${focused ? 'text-ink font-sans-bold' : 'text-ink-4 font-sans-medium'}`}>
      {label}
    </Text>
  </View>
);

// A barra em si (altura, filete, tarja deslizante) é o CatalogTabBar. No SITE não
// existe barra de abas: a navegação é o cabeçalho (src/components/web).
const SEM_BARRA_NA_WEB = EH_WEB ? () => null : (props: any) => <CatalogTabBar {...props} />;
const tabOptions: BottomTabNavigationOptions = { headerShown: false, tabBarShowLabel: false };

// ─── Tabs do Usuário (Cliente) ───────────────────────────────────────────────

function UserTabs() {
  return (
    <UserTab.Navigator screenOptions={tabOptions} tabBar={SEM_BARRA_NA_WEB}>
      <UserTab.Screen name="Feed" component={FeedScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon glifo={{ ativo: 'hanger', inativo: 'hanger' }} label="Vitrine" focused={focused} /> }} />
      <UserTab.Screen name="Buscar" component={SearchScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon glifo={{ ativo: 'magnify', inativo: 'magnify' }} label="Busca" focused={focused} /> }} />
      <UserTab.Screen name="Salvos" component={EH_WEB ? comLogin(WishlistScreen) : WishlistScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon glifo={{ ativo: 'heart', inativo: 'heart-outline' }} label="Salvos" focused={focused} /> }} />
      <UserTab.Screen name="Perfil" component={EH_WEB ? comLogin(ProfileScreen, 600) : ProfileScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon glifo={{ ativo: 'account', inativo: 'account-outline' }} label="Perfil" focused={focused} /> }} />
    </UserTab.Navigator>
  );
}

// ─── Tabs da Empresa (Business) ──────────────────────────────────────────────

function BusinessTabs() {
  return (
    <BusinessTab.Navigator screenOptions={tabOptions} tabBar={SEM_BARRA_NA_WEB}>
      <BusinessTab.Screen name="Dashboard" component={CompanyDashboardScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon glifo={{ ativo: 'storefront', inativo: 'storefront-outline' }} label="Início" focused={focused} /> }} />
      <BusinessTab.Screen name="Catalogo" component={CompanyCatalogScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon glifo={{ ativo: 'package-variant', inativo: 'package-variant-closed' }} label="Estoque" focused={focused} /> }} />
      <BusinessTab.Screen name="Insights" component={CompanyInsightsScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon glifo={{ ativo: 'chart-box', inativo: 'chart-box-outline' }} label="Insights" focused={focused} /> }} />
      <BusinessTab.Screen name="Perfil" component={CompanyProfileScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon glifo={{ ativo: 'store-cog', inativo: 'store-cog-outline' }} label="Marca" focused={focused} /> }} />
    </BusinessTab.Navigator>
  );
}

// ─── App Root (Stack Principal) ───────────────────────────────────────────────

export default function App(): React.ReactElement | null {
  // As fontes de ícones entram aqui, uma vez só, antes da primeira tela: sem isso
  // cada componente pedia o arquivo ao mesmo tempo e, no Expo Go, o download do
  // Ionicons falhava (ícones invisíveis em todo o app).
  const [fontsLoaded, erroDeFonte] = useFonts({
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
    Archivo_400Regular,
    Archivo_400Regular_Italic,
    Archivo_500Medium,
    Archivo_600SemiBold,
    Archivo_700Bold,
  });

  const [rotaInicial, setRotaInicial] = useState<RotaInicial | null>(null);

  useEffect(() => {
    resolverRotaInicial().then(setRotaInicial);
  }, []);

  // Sessão encerrada (logout, token recusado pelo backend, refresh que falhou):
  // limpa o que é da pessoa anterior — painel lembrado e o DNA de estilo local,
  // que não é por usuário — e volta ao Login.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((evento) => {
      if (evento !== 'SIGNED_OUT') return;
      AsyncStorage.removeItem(PAPEL_KEY).catch(() => {});
      resetProfile().catch(() => {});
      if (navigationRef.isReady()) {
        navigationRef.reset({ index: 0, routes: [{ name: 'Login' }] });
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Se alguma fonte falhar, o app abre mesmo assim (com a fonte do sistema) em vez
  // de ficar preso na tela de abertura.
  const pronto = (fontsLoaded || !!erroDeFonte) && rotaInicial !== null;

  useEffect(() => {
    if (pronto) SplashScreen.hideAsync().catch(() => {});
  }, [pronto]);

  // Guarda qual painel está aberto, para reabrir direto nele.
  const lembrarPainel = () => {
    const raiz = navigationRef.getRootState();
    const nome = raiz?.routes[raiz.index]?.name;
    definirTela(navigationRef.getCurrentRoute()?.name ?? nome); // o logger anota em que tela o erro ocorreu
    if (nome === 'MainUser' || nome === 'MainBusiness') {
      AsyncStorage.setItem(PAPEL_KEY, nome).catch(() => {});
    }
  };

  // Site: o Mercado Pago devolve para `/?pagamento=aprovado&pedido=<id>`. Abre
  // Meus pedidos com esse pedido em destaque e limpa a URL.
  const voltarDoPagamento = () => {
    if (Platform.OS !== 'web') return;
    const loc = (globalThis as any).location;
    if (!loc?.search) return;
    const q = new URLSearchParams(loc.search);
    if (!q.get('pagamento')) return;
    const pedidoId = q.get('pedido') ?? undefined;
    (globalThis as any).history?.replaceState(null, '', loc.pathname);
    if (rotaInicial === 'MainUser' || rotaInicial === 'MainBusiness') {
      (navigationRef as any).navigate('Pedidos', { pedidoId });
    }
  };

  // Mantém a splash (branca, ver app.json) até a fonte carregar — sem isso a
  // primeira tela pisca com a fonte do sistema antes de trocar pra Archivo.
  if (!pronto) return null;

  return (
    <ErrorBoundary>
    <SafeAreaProvider>
    <NavigationContainer
      ref={navigationRef}
      linking={linking}
      documentTitle={{ formatter: () => 'Lookly' }}
      onStateChange={lembrarPainel}
      onReady={() => { lembrarPainel(); voltarDoPagamento(); }}
    >
      <SiteShell>
      {/* Inicial: Login, ou direto o painel quando já há sessão salva */}
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName={rotaInicial ?? 'Login'}
        screenLayout={EH_WEB ? (props) => <ColunaDaPagina {...props} /> : undefined}
      >
        
        {/* Fluxo de Autenticação */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="RegisterUser" component={RegisterUserScreen} />
        <Stack.Screen name="RegisterCompany" component={RegisterCompanyScreen} />
        <Stack.Screen name="ConfirmEmail" component={ConfirmEmailScreen} />

        {/* Dashboards (Tabs de acordo com o perfil) */}
        <Stack.Screen name="MainUser" component={UserTabs} />
        <Stack.Screen name="MainBusiness" component={BusinessTabs} />

        {/* Telas Auxiliares (Abrem sobre as Tabs) */}
        <Stack.Screen 
          name="AddProduct" 
          component={AddProductScreen} 
          options={{ animation: 'slide_from_bottom' }} 
        />
        <Stack.Screen
          name="ImportProducts"
          component={ImportProductsScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen 
          name="Carrinho" 
          component={CarrinhoScreen} 
          options={{ animation: 'slide_from_right' }} 
        />
        <Stack.Screen
          name="Checkout"
          component={CheckoutScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Pedidos"
          component={PedidoScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="CreateStore"
          component={CreateStoreScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="StoreDetail"
          component={StoreDetailScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="BodyProfile"
          component={BodyProfileScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="EditStore"
          component={EditStoreScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="SellerDocument"
          component={SellerDocumentScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="ExcluirConta"
          component={ExcluirContaScreen}
          options={{ animation: 'slide_from_right' }}
        />
        {/* Página da peça: só o site usa (no app a peça abre numa janela) */}
        <Stack.Screen name="Peca" component={PecaScreen} />
        <Stack.Screen name="Vendas" component={VendasScreen} />
        <Stack.Screen name="HistoricoEstoque" component={HistoricoEstoqueScreen} />
        {/* Administração: o botão só aparece para o admin; o servidor recusa os demais */}
        <Stack.Screen name="Admin" component={AdminScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen
          name="ComingSoon"
          component={ComingSoonScreen}
          options={{ animation: 'slide_from_right' }}
        />

      </Stack.Navigator>
      </SiteShell>
    </NavigationContainer>
    </SafeAreaProvider>
    </ErrorBoundary>
  );
}
