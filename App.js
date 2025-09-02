import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  ScrollView,
  SafeAreaView,
  Modal,
  Pressable,
  Animated,
  Dimensions,
  TextInput,
  ImageBackground,
} from 'react-native';

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const Stack = createNativeStackNavigator();

// --- Paleta de Cores e Mapeamento de Ícones ---
const COLORS = {
  backgroundWhite: '#F2F2F2',
  cardWhite: '#ffffff',
  textGray: '#666',
  textDark: '#333',
  typeFire: '#FD7D24',
  typeWater: '#4592C4',
  typeGrass: '#9BCC50',
  typePoison: '#B97FC9',
  typeBug: '#729F3F',
  typeElectric: '#EED535',
  typeGround: '#F7DE3F',
  typeRock: '#A38C21',
  typeFighting: '#D56723',
  typeNormal: '#A4ACAF',
};

const TYPE_ICONS = {
  fire: 'fire',
  water: 'water',
  grass: 'leaf',
  poison: 'skull',
  bug: 'bug',
  normal: 'circle',
  electric: 'flash',
  ground: 'earth',
  fighting: 'karate',
};

// --- Funções Auxiliares ---
const translateText = async (text) => {
  try {
    const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|pt`);
    const data = await response.json();
    return data.responseData.translatedText;
  } catch (error) {
    console.error('Erro na tradução:', error);
    return "Falha na tradução.";
  }
};

const getCardColor = (type) => {
  return COLORS[`type${type.charAt(0).toUpperCase() + type.slice(1)}`] || COLORS.textGray;
};

const getTypeIconName = (type) => {
  return TYPE_ICONS[type] || 'pokeball';
};

// --- Componente de Modal para Exibir a Sigla ---
const StatMeaningModal = ({ visible, onClose, statName, statMeaning }) => {
  return (
    <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
      <Pressable style={modalStyles.modalOverlay} onPress={onClose}>
        <View style={modalStyles.modalContainer}>
          <Text style={modalStyles.modalTitle}>{statName}</Text>
          <Text style={modalStyles.modalText}>{statMeaning}</Text>
          <Pressable style={modalStyles.modalButton} onPress={onClose}>
            <Text style={modalStyles.modalButtonText}>Fechar</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
};

// --- Tela de Apresentação (Splash Screen) com Animação ---
function SplashScreen({ navigation }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1500,
      useNativeDriver: true,
    }).start(() => {
      setTimeout(() => {
        navigation.replace('PokemonList');
      }, 1500);
    });
  }, [fadeAnim, navigation]);

  return (
    <View style={splashStyles.container}>
      <Animated.View style={{ opacity: fadeAnim, alignItems: 'center' }}>
        <Image
          source={require('./assets/7.png')} // Certifique-se que o arquivo existe
          style={splashStyles.logo}
        />
      </Animated.View>
    </View>
  );
}

// --- Tela de Lista de Pokémon ---
const POKEAPI_URL = 'https://pokeapi.co/api/v2/pokemon?limit=151';

function PokemonList({ navigation }) {
  const [pokemons, setPokemons] = useState([]);
  const [filteredPokemons, setFilteredPokemons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchPokemons();
  }, []);

  const fetchPokemons = async () => {
    try {
      const response = await fetch(POKEAPI_URL);
      const data = await response.json();
      const pokemonList = data.results;

      const pokemonsWithDetails = await Promise.all(
        pokemonList.map(async (pokemon) => {
          const detailResponse = await fetch(pokemon.url);
          const detailData = await detailResponse.json();
          return {
            id: detailData.id,
            name: detailData.name,
            image: detailData.sprites.other['official-artwork'].front_default,
            types: detailData.types.map(t => t.type.name),
          };
        })
      );
      setPokemons(pokemonsWithDetails);
      setFilteredPokemons(pokemonsWithDetails);
    } catch (error) {
      console.error('Erro ao buscar Pokémon:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text) => {
    setSearchQuery(text);
    if (text) {
      const filtered = pokemons.filter(
        (pokemon) =>
          pokemon.name.toLowerCase().includes(text.toLowerCase()) ||
          String(pokemon.id).padStart(3, '0').includes(text)
      );
      setFilteredPokemons(filtered);
    } else {
      setFilteredPokemons(pokemons);
    }
  };

  const renderPokemon = ({ item }) => (
    <TouchableOpacity
      style={[listStyles.pokemonItem, { backgroundColor: getCardColor(item.types[0]) }]}
      onPress={() => navigation.navigate('PokemonDetails', { pokemonId: item.id })}
    >
      <ImageBackground
        source={require('./assets/6.png')} // Certifique-se que o arquivo existe
        style={listStyles.pokemonCardContent}
        imageStyle={listStyles.pokeballBackgroundCard}
      >
        <View style={listStyles.pokemonInfoContainer}>
          <Text style={listStyles.pokemonNumberList}>#{String(item.id).padStart(3, '0')}</Text>
          <Text style={listStyles.pokemonNameList}>{item.name}</Text>
          <View style={listStyles.typesContainerList}>
            {item.types.map((type, index) => (
              <View key={index} style={[listStyles.typeBadgeList, { backgroundColor: getCardColor(type) }]}>
                <Icon name={getTypeIconName(type)} size={16} color={COLORS.cardWhite} />
              </View>
            ))}
          </View>
        </View>
        <Image style={listStyles.pokemonImage} source={{ uri: item.image }} />
      </ImageBackground>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[listStyles.loadingContainer, { backgroundColor: COLORS.backgroundWhite }]}>
        <ActivityIndicator size="large" color={COLORS.textDark} />
        <Text style={{ color: COLORS.textDark, marginTop: 10 }}>Carregando Pokédex...</Text>
      </View>
    );
  }

  return (
    <View style={[listStyles.container, { backgroundColor: COLORS.backgroundWhite }]}>
      <View style={listStyles.headerContainer}>
        <Image
          source={require('./assets/7.png')} // Certifique-se que o arquivo existe
          style={listStyles.headerLogo}
        />
        <TextInput
          style={listStyles.searchInput}
          placeholder="O que você está procurando?"
          placeholderTextColor="#aaa"
          value={searchQuery}
          onChangeText={handleSearch}
        />
      </View>
      <FlatList
        data={filteredPokemons}
        renderItem={renderPokemon}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={listStyles.listContainer}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

// --- Tela de Detalhes do Pokémon ---
function PokemonDetails({ route, navigation }) {
  const { pokemonId } = route.params;
  const [pokemon, setPokemon] = useState(null);
  const [pokemonSpecies, setPokemonSpecies] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedStat, setSelectedStat] = useState('');
  const [selectedStatMeaning, setSelectedStatMeaning] = useState('');
  const [activeTab, setActiveTab] = useState('sobre');
  const [translatedDescription, setTranslatedDescription] = useState('');

  useEffect(() => {
    fetchPokemonDetails();
  }, []);

  const fetchPokemonDetails = async () => {
    try {
      const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonId}`);
      const pokemonData = await pokemonResponse.json();
      setPokemon(pokemonData);

      const speciesResponse = await fetch(pokemonData.species.url);
      const speciesData = await speciesResponse.json();
      setPokemonSpecies(speciesData);

      const englishDescription = speciesData?.flavor_text_entries.find(entry => entry.language.name === 'en')?.flavor_text.replace(/\s+/g, ' ');
      if (englishDescription) {
        const translated = await translateText(englishDescription);
        setTranslatedDescription(translated);
      }
    } catch (error) {
      console.error('Erro ao buscar detalhes do Pokémon:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatStatName = (name) => {
    switch (name) {
      case 'hp': return 'HP';
      case 'attack': return 'ATAQUE';
      case 'defense': return 'DEFESA';
      case 'special-attack': return 'ATK. ESP.';
      case 'special-defense': return 'DEF. ESP.';
      case 'speed': return 'VELOCIDADE';
      default: return name;
    }
  };

  const getStatMeaning = (name) => {
    const meanings = {
      'hp': 'Health Points - Pontos de Vida, indicam o quanto um Pokémon pode aguentar de dano antes de ser nocauteado.',
      'attack': 'Ataque - Determina o poder de golpes físicos do Pokémon.',
      'defense': 'Defesa - Determina a resistência do Pokémon a golpes físicos.',
      'special-attack': 'Ataque Especial - Determina o poder de golpes especiais do Pokémon.',
      'special-defense': 'Defesa Especial - Determina a resistência do Pokémon a golpes especiais.',
      'speed': 'Velocidade - Determina qual Pokémon age primeiro em batalha.',
    };
    return meanings[name] || "Significado não disponível.";
  };

  const handleStatPress = (stat) => {
    setSelectedStat(formatStatName(stat.stat.name));
    setSelectedStatMeaning(getStatMeaning(stat.stat.name));
    setModalVisible(true);
  };

  const mainColor = pokemon && pokemon.types.length > 0 ? getCardColor(pokemon.types[0].type.name) : COLORS.textDark;

  if (loading) {
    return (
      <View style={[detailsStyles.loadingContainer, { backgroundColor: COLORS.backgroundWhite }]}>
        <ActivityIndicator size="large" color={COLORS.textDark} />
      </View>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'sobre':
        return (
          <View style={detailsStyles.contentSection}>
            <Text style={detailsStyles.aboutText}>{translatedDescription || 'Descrição não disponível.'}</Text>
            <View style={detailsStyles.aboutInfoSection}>
              <View style={detailsStyles.aboutInfoRow}>
                <Text style={detailsStyles.aboutInfoLabel}>Espécie</Text>
                <Text style={detailsStyles.aboutInfoValue}>{pokemonSpecies?.genera.find(entry => entry.language.name === 'en')?.genus}</Text>
              </View>
              <View style={detailsStyles.aboutInfoRow}>
                <Text style={detailsStyles.aboutInfoLabel}>Altura</Text>
                <Text style={detailsStyles.aboutInfoValue}>{pokemon.height / 10} m</Text>
              </View>
              <View style={detailsStyles.aboutInfoRow}>
                <Text style={detailsStyles.aboutInfoLabel}>Peso</Text>
                <Text style={detailsStyles.aboutInfoValue}>{pokemon.weight / 10} kg</Text>
              </View>
              <View style={detailsStyles.aboutInfoRow}>
                <Text style={detailsStyles.aboutInfoLabel}>Habilidades</Text>
                <Text style={detailsStyles.aboutInfoValue}>{pokemon.abilities.map(a => a.ability.name).join(', ')}</Text>
              </View>
            </View>
          </View>
        );
      case 'estatisticas':
        return (
          <View style={detailsStyles.contentSection}>
            <View style={detailsStyles.statsList}>
              {pokemon.stats.map((stat, index) => (
                <View key={index} style={detailsStyles.statRow}>
                  <TouchableOpacity onPress={() => handleStatPress(stat)} style={detailsStyles.statNameTouchArea}>
                    <Text style={detailsStyles.statName}>{formatStatName(stat.stat.name)}</Text>
                  </TouchableOpacity>
                  <Text style={detailsStyles.statValue}>{stat.base_stat}</Text>
                  <View style={detailsStyles.statBarContainer}>
                    <View style={[detailsStyles.statBar, { width: `${(stat.base_stat / 255) * 100}%`, backgroundColor: mainColor }]} />
                  </View>
                </View>
              ))}
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <ScrollView style={detailsStyles.container}>
      <View style={[detailsStyles.header, { backgroundColor: mainColor }]}>
        <TouchableOpacity style={detailsStyles.backButton} onPress={() => navigation.goBack()}>
          <Image source={require('./assets/5.png')} style={detailsStyles.backArrowImage} />
        </TouchableOpacity>
        <Image style={detailsStyles.pokemonImage} source={{ uri: pokemon.sprites.other['official-artwork'].front_default }} />
        <View style={detailsStyles.headerContent}>
          <View style={detailsStyles.headerInfo}>
            <Text style={detailsStyles.pokemonNumber}>#{String(pokemon.id).padStart(3, '0')}</Text>
            <Text style={detailsStyles.pokemonName}>{pokemon.name}</Text>
            <View style={detailsStyles.typesContainer}>
              {pokemon.types.map((type, index) => (
                <View key={index} style={[detailsStyles.typeBadge, { backgroundColor: getCardColor(type.type.name) }]}>
                  <Icon name={getTypeIconName(type.type.name)} size={18} color={COLORS.cardWhite} />
                  <Text style={detailsStyles.typeText}>{type.type.name}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>
      <View style={detailsStyles.body}>
        <View style={detailsStyles.tabsContainer}>
          <TouchableOpacity onPress={() => setActiveTab('sobre')} style={detailsStyles.tabButton}>
            <Text style={[detailsStyles.tabText, activeTab === 'sobre' && detailsStyles.tabTextActive]}>Sobre</Text>
            {activeTab === 'sobre' && <View style={[detailsStyles.tabIndicator, { backgroundColor: mainColor }]} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setActiveTab('estatisticas')} style={detailsStyles.tabButton}>
            <Text style={[detailsStyles.tabText, activeTab === 'estatisticas' && detailsStyles.tabTextActive]}>Estatísticas Base</Text>
            {activeTab === 'estatisticas' && <View style={[detailsStyles.tabIndicator, { backgroundColor: mainColor }]} />}
          </TouchableOpacity>
        </View>
        {renderContent()}
      </View>
      <StatMeaningModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        statName={selectedStat}
        statMeaning={selectedStatMeaning}
      />
    </ScrollView>
  );
}

// --- Componente Principal (Navegação) ---
export default function App() {
  return (
    <SafeAreaView style={mainStyles.container}>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="SplashScreen" screenOptions={{ headerShown: false }}>
          <Stack.Screen name="SplashScreen" component={SplashScreen} />
          <Stack.Screen name="PokemonList" component={PokemonList} />
          <Stack.Screen name="PokemonDetails" component={PokemonDetails} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaView>
  );
}

// --- Estilos Agrupados por Componente ---

const mainStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundWhite,
  },
});

const splashStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.cardWhite,
  },
  logo: {
    width: 280,
    height: 280,
    resizeMode: 'contain',
  },
});

const listStyles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
  },
  headerContainer: {
    padding: 20,
    paddingTop: 60,
  },
  headerLogo: {
    width: 180,
    height: 60,
    resizeMode: 'contain',
    marginBottom: 20,
  },
  searchInput: {
    height: 50,
    backgroundColor: COLORS.cardWhite,
    borderRadius: 25,
    paddingHorizontal: 20,
    fontSize: 16,
    color: COLORS.textDark,
    elevation: 2,
  },
  listContainer: {
    paddingHorizontal: 10,
    paddingBottom: 20,
  },
  pokemonItem: {
    borderRadius: 15,
    marginVertical: 10,
    width: '100%',
    alignSelf: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    height: 120,
  },
  pokemonCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 20,
  },
  pokeballBackgroundCard: {
    opacity: 0.3,
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    resizeMode: 'contain',
    tintColor: 'rgba(255,255,255,0.4)',
  },
  pokemonImage: {
    width: 100,
    height: 100,
    resizeMode: 'contain',
  },
  pokemonInfoContainer: {
    alignItems: 'flex-start',
    flex: 1,
  },
  pokemonNameList: {
    fontSize: 24,
    fontWeight: 'bold',
    textTransform: 'capitalize',
    color: COLORS.cardWhite,
  },
  pokemonNumberList: {
    fontSize: 16,
    color: COLORS.cardWhite,
    opacity: 0.8,
  },
  typesContainerList: {
    flexDirection: 'row',
    marginTop: 5,
  },
  typeBadgeList: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: 15,
    marginRight: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
});

const detailsStyles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 20,
    minHeight: Dimensions.get('window').height * 0.45,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 60,
    left: 20,
    zIndex: 1,
    padding: 5,
  },
  backArrowImage: {
    width: 25,
    height: 25,
    tintColor: COLORS.cardWhite,
  },
  pokemonImage: {
    width: Dimensions.get('window').width * 0.4,
    height: Dimensions.get('window').width * 0.4,
    resizeMode: 'contain',
    zIndex: 1,
  },
  headerContent: {
    flex: 1,
    alignItems: 'flex-end',
  },
  headerInfo: {
    alignItems: 'flex-end',
  },
  pokemonNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.cardWhite,
    opacity: 0.8,
  },
  pokemonName: {
    fontSize: 38,
    fontWeight: 'bold',
    color: COLORS.cardWhite,
    textTransform: 'capitalize',
    textAlign: 'right',
  },
  typesContainer: {
    flexDirection: 'row',
    marginTop: 5,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginLeft: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  typeText: {
    color: COLORS.cardWhite,
    fontWeight: 'bold',
    textTransform: 'capitalize',
    fontSize: 15,
  },
  body: {
    flex: 1,
    backgroundColor: COLORS.cardWhite,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30,
    padding: 20,
  },
  tabsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  tabButton: {
    paddingVertical: 10,
    alignItems: 'center',
    flex: 1,
  },
  tabText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textGray,
  },
  tabTextActive: {
    color: COLORS.textDark,
  },
  tabIndicator: {
    width: '60%',
    height: 3,
    marginTop: 5,
    borderRadius: 1.5,
  },
  contentSection: {
    paddingHorizontal: 15,
  },
  aboutText: {
    fontSize: 15,
    textAlign: 'justify',
    marginBottom: 20,
    lineHeight: 22,
    color: COLORS.textDark,
  },
  aboutInfoSection: {
    marginTop: 20,
    padding: 15,
    backgroundColor: COLORS.backgroundWhite,
    borderRadius: 10,
  },
  aboutInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  aboutInfoLabel: {
    fontWeight: 'bold',
    color: COLORS.textDark,
    flex: 1,
    fontSize: 15,
  },
  aboutInfoValue: {
    color: COLORS.textGray,
    flex: 1.5,
    textAlign: 'right',
    textTransform: 'capitalize',
    fontSize: 15,
  },
  statsList: {
    marginTop: 10,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingVertical: 5,
  },
  statNameTouchArea: {
    width: 90,
    paddingVertical: 5,
  },
  statName: {
    fontSize: 13,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    color: COLORS.textDark,
  },
  statBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
    marginLeft: 10,
  },
  statBar: {
    height: '100%',
  },
  statValue: {
    width: 35,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.textDark,
    marginLeft: 10,
  },
});

const modalStyles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 10,
    color: COLORS.textDark,
  },
  modalText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: COLORS.textGray,
  },
  modalButton: {
    backgroundColor: COLORS.textDark,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
  },
  modalButtonText: {
    color: COLORS.cardWhite,
    fontWeight: 'bold',
  },
});