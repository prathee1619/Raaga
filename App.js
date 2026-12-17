
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  TextInput,
  Alert,
} from 'react-native';

import Slider from '@react-native-community/slider';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';

import { songs, defaultPlaylists } from './playlists';

const formatTime = (seconds = 0) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
};

export default function App() {
  const player = useAudioPlayer(songs[0].source);
  const status = useAudioPlayerStatus(player);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [likedSongs, setLikedSongs] = useState([]);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('Home');
  const [playlists, setPlaylists] = useState(defaultPlaylists);
  const [playlistName, setPlaylistName] = useState('');
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [playlistsLoaded, setPlaylistsLoaded] = useState(false);

  const currentSong = songs[currentIndex];

  // Load liked songs
  useEffect(() => {
    const loadLikes = async () => {
      try {
        const saved = await AsyncStorage.getItem('raaga_liked_songs');

        if (saved) {
          setLikedSongs(JSON.parse(saved));
        }
      } catch (error) {
        console.log('Could not load liked songs:', error);
      }
    };

    loadLikes();
  }, []);

  // Save liked songs
  useEffect(() => {
    AsyncStorage.setItem(
      'raaga_liked_songs',
      JSON.stringify(likedSongs)
    ).catch(error => console.log(error));
  }, [likedSongs]);

  // Load saved playlists
  useEffect(() => {
    const loadPlaylists = async () => {
      try {
        const saved = await AsyncStorage.getItem('raaga_playlists');

        if (saved) {
          const parsed = JSON.parse(saved);

          if (Array.isArray(parsed)) {
            setPlaylists(parsed);
          }
        }
      } catch (error) {
        console.log('Could not load playlists:', error);
      } finally {
        setPlaylistsLoaded(true);
      }
    };

    loadPlaylists();
  }, []);

  // Save playlists
  useEffect(() => {
    if (!playlistsLoaded) return;

    AsyncStorage.setItem(
      'raaga_playlists',
      JSON.stringify(playlists)
    ).catch(error => console.log('Could not save playlists:', error));
  }, [playlists, playlistsLoaded]);

  // Track audio status
  useEffect(() => {
    if (status.playing !== undefined) {
      setIsPlaying(status.playing);
    }
  }, [status.playing]);

  // Play a song
  const playSong = (index) => {
    setCurrentIndex(index);
    player.replace(songs[index].source);
    player.play();
    setIsPlaying(true);
  };

  // Play or pause
  const togglePlayback = () => {
    if (isPlaying) {
      player.pause();
      setIsPlaying(false);
    } else {
      player.play();
      setIsPlaying(true);
    }
  };

  // Next song
  const nextSong = () => {
    const next = (currentIndex + 1) % songs.length;
    playSong(next);
  };

  // Previous song
  const previousSong = () => {
    if (status.currentTime > 3) {
      player.seekTo(0);
    } else {
      const previous =
        (currentIndex - 1 + songs.length) % songs.length;
      playSong(previous);
    }
  };

  // Like or unlike a song
  const toggleLike = (index) => {
    setLikedSongs(previous => {
      if (previous.includes(index)) {
        return previous.filter(item => item !== index);
      }

      return [...previous, index];
    });
  };

  // Create playlist
  const createPlaylist = () => {
    const name = playlistName.trim();

    if (!name) {
      Alert.alert('Raaga', 'Please enter a playlist name.');
      return;
    }

    setPlaylists(previous => [
      ...previous,
      {
        id: String(Date.now()),
        name,
        songIndices: [],
      },
    ]);

    setPlaylistName('');

    Alert.alert('Raaga', 'Your playlist has been created!');
  };

  // Add song to playlist
  const addToPlaylist = (playlistId, songIndex) => {
    setPlaylists(previous =>
      previous.map(playlist =>
        playlist.id === playlistId
          ? {
              ...playlist,
              songIndices: playlist.songIndices.includes(songIndex)
                ? playlist.songIndices
                : [...playlist.songIndices, songIndex],
            }
          : playlist
      )
    );

    Alert.alert('Raaga', 'Song added to playlist!');
  };

  // Delete playlist
  const deletePlaylist = (playlistId) => {
    Alert.alert(
      'Delete Playlist',
      'Are you sure you want to delete this playlist?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setPlaylists(previous =>
              previous.filter(
                playlist => playlist.id !== playlistId
              )
            );

            setSelectedPlaylist(previous =>
              previous?.id === playlistId ? null : previous
            );
          },
        },
      ]
    );
  };

  // Reusable playlist card
  const renderPlaylistCard = (playlist) => (
    <View style={styles.playlistCard} key={playlist.id}>
      <Pressable
        style={styles.playlistInfo}
        onPress={() => setSelectedPlaylist(playlist)}
      >
        <Text style={styles.cardEmoji}>🎧</Text>

        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{playlist.name}</Text>
          <Text style={styles.cardSubtitle}>
            {playlist.songIndices.length} songs
          </Text>
        </View>

        <Text style={styles.arrow}>›</Text>
      </Pressable>

      <Pressable
        style={styles.cardDeleteButton}
        onPress={() => deletePlaylist(playlist.id)}
      >
        <Text style={styles.cardDeleteText}>🗑</Text>
      </Pressable>
    </View>
  );

  // Song component
  const renderSong = (song, index) => (
    <View style={styles.songRow} key={song.id}>
      <Pressable
        style={styles.songInfo}
        onPress={() => playSong(index)}
      >
        <Text style={styles.songEmoji}>{song.emoji}</Text>

        <View style={{ flex: 1 }}>
          <Text style={styles.songTitle}>{song.title}</Text>
          <Text style={styles.songArtist}>{song.artist}</Text>
        </View>
      </Pressable>

      <Pressable onPress={() => toggleLike(index)}>
        <Text style={styles.heart}>
          {likedSongs.includes(index) ? '❤️' : '🤍'}
        </Text>
      </Pressable>
    </View>
  );

  // Home screen
  const renderHome = () => (
    <>
      <Text style={styles.heading}>Good afternoon!</Text>

      <Text style={styles.subtitle}>
        Find your rhythm with Raaga.
      </Text>

      <Text style={styles.sectionTitle}>Your Playlists</Text>

      {playlists.map(playlist => renderPlaylistCard(playlist))}

      <Text style={styles.sectionTitle}>All Songs</Text>

      {songs.map((song, index) => renderSong(song, index))}
    </>
  );

  // Search screen
  const renderSearch = () => {
    const filteredSongs = songs.filter(song =>
      `${song.title} ${song.artist}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    return (
      <>
        <Text style={styles.heading}>Search</Text>

        <TextInput
          style={styles.searchInput}
          placeholder="Search songs or artists..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
        />

        {filteredSongs.map(song => {
          const index = songs.findIndex(item => item.id === song.id);
          return renderSong(song, index);
        })}
      </>
    );
  };

  // Library screen
  const renderLibrary = () => (
    <>
      <Text style={styles.heading}>Your Library</Text>

      <Text style={styles.sectionTitle}>Liked Songs ❤️</Text>

      {likedSongs.length === 0 ? (
        <Text style={styles.emptyText}>
          Your liked songs will appear here.
        </Text>
      ) : (
        likedSongs.map(index => renderSong(songs[index], index))
      )}

      <Text style={styles.sectionTitle}>Create a Playlist</Text>

      <TextInput
        style={styles.searchInput}
        placeholder="Enter playlist name"
        placeholderTextColor="#999"
        value={playlistName}
        onChangeText={setPlaylistName}
      />

      <Pressable
        style={styles.createButton}
        onPress={createPlaylist}
      >
        <Text style={styles.createButtonText}>
          + Create Playlist
        </Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Your Playlists</Text>

      {playlists.length === 0 ? (
        <Text style={styles.emptyText}>
          You have no playlists yet. Create one above!
        </Text>
      ) : (
        playlists.map(playlist => renderPlaylistCard(playlist))
      )}
    </>
  );

  // Playlist details
  const renderPlaylistDetails = () => {
    const playlist = playlists.find(
      item => item.id === selectedPlaylist.id
    );

    if (!playlist) return null;

    return (
      <>
        <Pressable onPress={() => setSelectedPlaylist(null)}>
          <Text style={styles.backButton}>‹ Back</Text>
        </Pressable>

        <Text style={styles.heading}>{playlist.name}</Text>

        <Text style={styles.subtitle}>
          Your music collection
        </Text>

        <Pressable
          style={styles.deleteButton}
          onPress={() => deletePlaylist(playlist.id)}
        >
          <Text style={styles.deleteButtonText}>
            🗑 Delete Playlist
          </Text>
        </Pressable>

        {playlist.songIndices.map(index =>
          renderSong(songs[index], index)
        )}

        <Text style={styles.sectionTitle}>Add Songs</Text>

        {songs.map((song, index) => (
          <View style={styles.songRow} key={song.id}>
            <View style={styles.songInfo}>
              <Text style={styles.songEmoji}>{song.emoji}</Text>

              <View style={{ flex: 1 }}>
                <Text style={styles.songTitle}>{song.title}</Text>
                <Text style={styles.songArtist}>{song.artist}</Text>
              </View>
            </View>

            <Pressable
              onPress={() => addToPlaylist(playlist.id, index)}
            >
              <Text style={styles.addButton}>
                {playlist.songIndices.includes(index) ? '✓' : '+'}
              </Text>
            </Pressable>
          </View>
        ))}
      </>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#101010"
      />

      <View style={styles.header}>
        <Text style={styles.logo}>♫ RAAGA</Text>
        <Text style={styles.headerText}>Feel every beat.</Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={{ paddingBottom: 220 }}
        showsVerticalScrollIndicator={false}
      >
        {selectedPlaylist
          ? renderPlaylistDetails()
          : tab === 'Home'
            ? renderHome()
            : tab === 'Search'
              ? renderSearch()
              : renderLibrary()}
      </ScrollView>

      {/* Music Player */}
      <View style={styles.bottomArea}>
        <View style={styles.miniPlayer}>
          <Pressable
            style={styles.miniInfo}
            onPress={() => {
              setSelectedPlaylist(null);
              setTab('Home');
            }}
          >
            <Text style={styles.miniEmoji}>
              {currentSong.emoji}
            </Text>

            <View style={{ flex: 1 }}>
              <Text style={styles.miniTitle}>
                {currentSong.title}
              </Text>

              <Text style={styles.miniArtist}>
                {currentSong.artist}
              </Text>
            </View>
          </Pressable>

          <Pressable onPress={togglePlayback}>
            <Text style={styles.miniControl}>
              {isPlaying ? '⏸' : '▶'}
            </Text>
          </Pressable>

          <Pressable onPress={nextSong}>
            <Text style={styles.miniControl}>⏭</Text>
          </Pressable>
        </View>

        {/* Progress bar */}
        <View style={styles.progressContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={Math.max(status.duration || 0, 1)}
            value={Math.min(
              status.currentTime || 0,
              status.duration || 0
            )}
            minimumTrackTintColor="#D64B83"
            maximumTrackTintColor="#555"
            thumbTintColor="#FFFFFF"
            onSlidingComplete={value => player.seekTo(value)}
          />

          <View style={styles.timeRow}>
            <Text style={styles.timeText}>
              {formatTime(status.currentTime)}
            </Text>

            <Text style={styles.timeText}>
              {formatTime(status.duration)}
            </Text>
          </View>
        </View>

        {/* Player controls */}
        <View style={styles.fullControls}>
          <Pressable onPress={previousSong}>
            <Text style={styles.control}>⏮</Text>
          </Pressable>

          <Pressable
            onPress={togglePlayback}
            style={styles.playButton}
          >
            <Text style={styles.playButtonText}>
              {isPlaying ? 'Ⅱ' : '▶'}
            </Text>
          </Pressable>

          <Pressable onPress={nextSong}>
            <Text style={styles.control}>⏭</Text>
          </Pressable>
        </View>

        {/* Navigation */}
        <View style={styles.navigation}>
          {['Home', 'Search', 'Library'].map(item => (
            <Pressable
              key={item}
              style={styles.navItem}
              onPress={() => {
                setSelectedPlaylist(null);
                setTab(item);
              }}
            >
              <Text
                style={[
                  styles.navText,
                  tab === item && styles.activeNav,
                ]}
              >
                {item === 'Home'
                  ? '⌂'
                  : item === 'Search'
                    ? '⌕'
                    : '▤'}
              </Text>

              <Text
                style={[
                  styles.navLabel,
                  tab === item && styles.activeNav,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#101010',
  },

  header: {
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 15,
    backgroundColor: '#181818',
  },

  logo: {
    color: '#E85A91',
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: 3,
  },

  headerText: {
    color: '#AAAAAA',
    marginTop: 3,
    fontSize: 13,
  },

  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },

  heading: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
    marginBottom: 7,
  },

  subtitle: {
    color: '#AAAAAA',
    fontSize: 14,
    marginBottom: 25,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 15,
  },

  playlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#242424',
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
  },

  playlistInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
  },

  cardEmoji: {
    fontSize: 28,
    marginRight: 15,
  },

  cardTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  cardSubtitle: {
    color: '#999999',
    fontSize: 12,
    marginTop: 5,
  },

  arrow: {
    color: '#E85A91',
    fontSize: 28,
    marginLeft: 8,
  },

  cardDeleteButton: {
    backgroundColor: '#3A2028',
    width: 42,
    height: 42,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },

  cardDeleteText: {
    fontSize: 19,
  },

  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1D1D1D',
    padding: 12,
    borderRadius: 12,
    marginBottom: 9,
  },

  songInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },

  songEmoji: {
    fontSize: 27,
    marginRight: 13,
  },

  songTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  songArtist: {
    color: '#999999',
    fontSize: 12,
    marginTop: 4,
  },

  heart: {
    fontSize: 23,
    paddingHorizontal: 7,
  },

  searchInput: {
    backgroundColor: '#252525',
    borderRadius: 12,
    color: '#FFFFFF',
    padding: 15,
    marginBottom: 15,
    fontSize: 14,
  },

  createButton: {
    backgroundColor: '#D64B83',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },

  createButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  emptyText: {
    color: '#999999',
    marginVertical: 15,
  },

  backButton: {
    color: '#E85A91',
    fontSize: 17,
    marginBottom: 20,
  },

  addButton: {
    color: '#E85A91',
    fontSize: 25,
    paddingHorizontal: 10,
  },

  deleteButton: {
    backgroundColor: '#3A2028',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 15,
  },

  deleteButtonText: {
    color: '#FF6B81',
    fontWeight: 'bold',
  },

  bottomArea: {
    backgroundColor: '#181818',
    paddingHorizontal: 12,
    paddingTop: 8,
  },

  miniPlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#292929',
    borderRadius: 12,
    padding: 10,
  },

  miniInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },

  miniEmoji: {
    fontSize: 25,
    marginRight: 10,
  },

  miniTitle: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },

  miniArtist: {
    color: '#AAAAAA',
    fontSize: 11,
    marginTop: 3,
  },

  miniControl: {
    color: '#FFFFFF',
    fontSize: 22,
    paddingHorizontal: 9,
  },

  progressContainer: {
    marginTop: 3,
  },

  slider: {
    width: '100%',
    height: 25,
  },

  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 5,
  },

  timeText: {
    color: '#999999',
    fontSize: 10,
  },

  fullControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 45,
    paddingVertical: 9,
  },

  control: {
    color: '#FFFFFF',
    fontSize: 25,
  },

  playButton: {
    backgroundColor: '#E85A91',
    width: 43,
    height: 43,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },

  playButtonText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },

  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#333333',
    paddingVertical: 9,
  },

  navItem: {
    alignItems: 'center',
    minWidth: 65,
  },

  navText: {
    color: '#999999',
    fontSize: 22,
  },

  navLabel: {
    color: '#999999',
    fontSize: 11,
    marginTop: 3,
  },

  activeNav: {
    color: '#E85A91',
    fontWeight: 'bold',
  },
});
