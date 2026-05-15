// Bonsai MVP Android App - React Native / Expo
// File: App.tsx
//
// Phase 2 added:
// - Saved bonsai tree profiles during the app session
// - Basic tree journal entries
// - Tree collection screen
// - Ability to reassess or add notes to an existing tree
//
// Recommended stack:
// - Expo React Native
// - Android-first, iOS-ready later
// - Camera/photo capture via expo-image-picker
//
// Install dependencies:
// npx create-expo-app BonsaiApp --template blank-typescript
// cd BonsaiApp
// npx expo install expo-image-picker
// npm install @react-native-picker/picker
// Replace App.tsx with this file
// npx expo start --tunnel

import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Picker } from '@react-native-picker/picker';

type Screen = 'home' | 'intake' | 'assessment' | 'collection' | 'treeDetail' | 'journal' | 'more' | 'diagnose' | 'seasonal';

type BonsaiForm = {
  nickname: string;
  species: string;
  location: string;
  indoorOutdoor: string;
  estimatedAge: string;
  lastRepotted: string;
  wateringRoutine: string;
  mainConcern: string;
  experienceLevel: string;
};

type Assessment = ReturnType<typeof generateAssessment>;

type JournalEntry = {
  id: string;
  date: string;
  note: string;
  photoUri?: string;
};

type BonsaiTree = {
  id: string;
  nickname?: string;
  photoUri: string | null;
  form: BonsaiForm;
  assessment: Assessment;
  createdAt: string;
  updatedAt: string;
  journal: JournalEntry[];
  lastWateredAt?: string;
  fertilizerFrequency?: string;
  repottingMonth?: string;
  styleType?: string;
  healthTrend?: 'Improving' | 'Stable' | 'Declining';
  healthScore?: number;
  developmentStage?: string;
  milestone?: string;
};

const HERO_IMAGE = require('./assets/bonsai-hero.png');

const initialForm: BonsaiForm = {
  nickname: '',
  species: 'Unknown',
  location: '',
  indoorOutdoor: 'Outdoor',
  estimatedAge: '',
  lastRepotted: '',
  wateringRoutine: '',
  mainConcern: 'General assessment',
  experienceLevel: 'Beginner',
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [form, setForm] = useState<BonsaiForm>(initialForm);
  const [trees, setTrees] = useState<BonsaiTree[]>([]);
  const [selectedTreeId, setSelectedTreeId] = useState<string | null>(null);
  const [journalNote, setJournalNote] = useState('');
  const [journalPhotoUri, setJournalPhotoUri] = useState<string | undefined>(undefined);
  const [isLoaded, setIsLoaded] = useState(false);

  const assessment = useMemo(() => generateAssessment(form), [form]);

  useEffect(() => {
    loadTrees();
  }, []);

  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem('bonsaiTrees', JSON.stringify(trees));
    }
  }, [trees, isLoaded]);
  const selectedTree = trees.find((tree) => tree.id === selectedTreeId) || null;

  async function requestImagePermission() {
    const result = await ImagePicker.requestCameraPermissionsAsync();
    if (!result.granted) {
      Alert.alert('Camera permission needed', 'Please allow camera access so you can take a bonsai photo.');
      return false;
    }
    return true;
  }

  async function requestLibraryPermission() {
    const result = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!result.granted) {
      Alert.alert('Photo library permission needed', 'Please allow photo access so you can choose a bonsai image.');
      return false;
    }
    return true;
  }

  async function choosePhotoSource() {
    Alert.alert(
      'Add Bonsai Photo',
      'Choose how you would like to add your bonsai image.',
      [
        {
          text: 'Take Photo',
          onPress: () => launchCameraCapture(),
        },
        {
          text: 'Upload Photo',
          onPress: () => uploadPhoto(),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  }

  async function launchCameraCapture() {
    const permitted = await requestImagePermission();
    if (!permitted) return;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
      setForm(initialForm);
      setSelectedTreeId(null);
      setScreen('intake');
    }
  }

  async function uploadPhoto() {
    const permitted = await requestLibraryPermission();
    if (!permitted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
      setForm(initialForm);
      setSelectedTreeId(null);
      setScreen('intake');
    }
  }

  async function chooseDiagnosticPhotoSource() {
    Alert.alert(
      'Diagnose Bonsai',
      'Add a photo for a health and species review.',
      [
        {
          text: 'Take Photo',
          onPress: () => launchDiagnosticCamera(),
        },
        {
          text: 'Upload Photo',
          onPress: () => uploadDiagnosticPhoto(),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  }

  async function launchDiagnosticCamera() {
    const permitted = await requestImagePermission();
    if (!permitted) return;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
      setScreen('diagnose');
    }
  }

  async function uploadDiagnosticPhoto() {
    const permitted = await requestLibraryPermission();
    if (!permitted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
      setScreen('diagnose');
    }
  }

  async function addJournalPhoto() {
    const permitted = await requestLibraryPermission();
    if (!permitted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setJournalPhotoUri(result.assets[0].uri);
    }
  }

  async function loadTrees() {
    try {
      const storedTrees = await AsyncStorage.getItem('bonsaiTrees');
      if (storedTrees) {
        setTrees(JSON.parse(storedTrees));
      }
    } catch (error) {
      console.log('Failed to load saved trees', error);
    } finally {
      setIsLoaded(true);
    }
  }

  function updateForm<K extends keyof BonsaiForm>(key: K, value: BonsaiForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function saveTreeFromAssessment() {
    const now = new Date().toISOString();
    const savedTree: BonsaiTree = {
      id: createId(),
      nickname: form.nickname,
      createdAt: now,
      updatedAt: now,
      photoUri,
      form: { ...form },
      assessment,
      healthScore: 82,
      healthTrend: 'Stable',
      developmentStage: 'Early Development',
      milestone: 'Initial Assessment Complete',
      journal: [
        {
          id: createId(),
          date: now,
          note: 'Initial bonsai assessment created.',
          photoUri: photoUri || undefined,
        },
      ],
    };

    setTrees((current) => [savedTree, ...current]);
    setSelectedTreeId(savedTree.id);
    setScreen('treeDetail');
  }

  function openTree(tree: BonsaiTree) {
    setSelectedTreeId(tree.id);
    setScreen('treeDetail');
  }

  function startReassessment(tree: BonsaiTree) {
    setSelectedTreeId(tree.id);
    setPhotoUri(tree.photoUri);
    setForm(tree.form);
    setScreen('intake');
  }

  function saveReassessment() {
    if (!selectedTreeId) {
      saveTreeFromAssessment();
      return;
    }

    const now = new Date().toISOString();
    setTrees((current) =>
      current.map((tree) =>
        tree.id === selectedTreeId
          ? {
              ...tree,
              updatedAt: now,
              photoUri,
              form: { ...form },
              assessment,
              journal: [
                {
                  id: createId(),
                  date: now,
                  note: 'Tree reassessed with updated information.',
                  photoUri: photoUri || undefined,
                },
                ...tree.journal,
              ],
            }
          : tree
      )
    );
    setScreen('treeDetail');
  }

  function saveJournalEntry() {
    if (!selectedTreeId || !journalNote.trim()) {
      Alert.alert('Add a note', 'Please enter a journal note before saving.');
      return;
    }

    const now = new Date().toISOString();
    const entry: JournalEntry = {
      id: createId(),
      date: now,
      note: journalNote.trim(),
      photoUri: journalPhotoUri,
    };

    setTrees((current) =>
      current.map((tree) =>
        tree.id === selectedTreeId
          ? {
              ...tree,
              updatedAt: now,
              journal: [entry, ...tree.journal],
            }
          : tree
      )
    );

    setJournalNote('');
    setJournalPhotoUri(undefined);
    setScreen('treeDetail');
  }

  function resetNewAssessment() {
    setPhotoUri(null);
    setForm(initialForm);
    setSelectedTreeId(null);
    setScreen('home');
  }

  function startDiagnosis() {
    if (screen === 'treeDetail' && selectedTree) {
      setPhotoUri(selectedTree.photoUri);
      setForm(selectedTree.form);
      setScreen('diagnose');
      return;
    }

    chooseDiagnosticPhotoSource();
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        {screen === 'home' && (
          <View style={styles.newHomeContent}>
            <View style={styles.heroSection}>
              <Image source={HERO_IMAGE} style={styles.heroBackgroundImage} />
            </View>

            <View style={styles.dashboardCard}>
              <Text style={styles.dashboardHeading}>GET STARTED</Text>

              <View style={styles.dashboardGrid}>
                <DashboardButton emoji="📷" title="Add Tree" subtitle="Capture your bonsai" onPress={choosePhotoSource} />
                <DashboardButton emoji="🩺" title="Diagnose" subtitle="Assess tree health" onPress={chooseDiagnosticPhotoSource} />
                <DashboardButton emoji="🌳" title="My Trees" subtitle="View collection" onPress={() => setScreen('collection')} />
                <DashboardButton emoji="📘" title="Care Guide" subtitle="Learn and grow" onPress={() => setScreen('more')} />
              </View>

              <Text style={[styles.dashboardHeading, { marginTop: 14 }]}>TODAY</Text>

              <View style={styles.todayDashboardCard}>
                <Text style={styles.todayDashboardTitle}>{generateCareDashboard(trees).summary}</Text>

                {generateCareDashboard(trees).tasks.map((task, index) => (
                  <View key={index} style={styles.todayTaskRow}>
                    <Text style={styles.todayTaskDot}>•</Text>
                    <Text style={styles.todayTaskText}>{task}</Text>
                  </View>
                ))}
              </View>
            </View>

            <TouchableOpacity style={styles.tipCardCompact} onPress={() => setScreen('seasonal')}>
              <Text style={styles.tipEmoji}>🌸</Text>
              <View style={styles.tipTextWrap}>
                <Text style={styles.tipHeading}>SEASONAL TIP</Text>
                <Text style={styles.tipText}>Spring is a great time for repotting and new growth.</Text>
              </View>
              <Text style={styles.tipArrow}>›</Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === 'collection' && (
          <ScrollView contentContainerStyle={styles.content}>
            <Header title="My Trees" onBack={() => setScreen('home')} />
            {trees.length === 0 ? (
              <EmptyState title="No trees saved yet" body="Take or upload a bonsai photo, generate an assessment, and save it to begin your collection." />
            ) : (
              trees.map((tree) => (
                <TouchableOpacity key={tree.id} style={styles.treeListCard} onPress={() => openTree(tree)}>
                  {tree.photoUri ? <Image source={{ uri: tree.photoUri }} style={styles.treeThumb} /> : <View style={styles.treeThumbPlaceholder} />}
                  <View style={styles.treeListText}>
                    <Text style={styles.treeListTitle}>{getTreeName(tree)}</Text>
                    <Text style={styles.treeListSubtitle}>{tree.form.species} • {tree.form.indoorOutdoor}</Text>
                    <Text style={styles.treeListMeta}>Updated {formatDate(tree.updatedAt)}</Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        )}

        {screen === 'intake' && (
          <ScrollView contentContainerStyle={styles.content}>
            <Header title={selectedTreeId ? 'Reassess Tree' : 'Tree Intake'} onBack={() => (selectedTreeId ? setScreen('treeDetail') : setScreen('home'))} />

            {photoUri && <Image source={{ uri: photoUri }} style={styles.treeImage} />}

            <FormLabel label="Tree nickname" />
            <TextInput style={styles.input} placeholder="Example: Old Boxwood, Front Porch Juniper" value={form.nickname} onChangeText={(value) => updateForm('nickname', value)} />

            <FormLabel label="Species" />
            <View style={styles.pickerWrapper}>
              <Picker selectedValue={form.species} onValueChange={(value) => updateForm('species', value)}>
                <Picker.Item label="Unknown" value="Unknown" />
                <Picker.Item label="Juniper" value="Juniper" />
                <Picker.Item label="Ficus" value="Ficus" />
                <Picker.Item label="Boxwood" value="Boxwood" />
                <Picker.Item label="Chinese Elm" value="Chinese Elm" />
                <Picker.Item label="Japanese Maple" value="Japanese Maple" />
                <Picker.Item label="Pine" value="Pine" />
                <Picker.Item label="Other" value="Other" />
              </Picker>
            </View>

            <FormLabel label="Location / climate" />
            <TextInput style={styles.input} placeholder="Example: Madison, WI" value={form.location} onChangeText={(value) => updateForm('location', value)} />

            <FormLabel label="Indoor or outdoor" />
            <View style={styles.segmentRow}>
              {['Indoor', 'Outdoor'].map((option) => (
                <SegmentButton key={option} label={option} selected={form.indoorOutdoor === option} onPress={() => updateForm('indoorOutdoor', option)} />
              ))}
            </View>

            <FormLabel label="Estimated age" />
            <TextInput style={styles.input} placeholder="Example: 5 years, 25 years, unknown" value={form.estimatedAge} onChangeText={(value) => updateForm('estimatedAge', value)} />

            <FormLabel label="Last repotted" />
            <TextInput style={styles.input} placeholder="Example: Spring 2024, unknown, never" value={form.lastRepotted} onChangeText={(value) => updateForm('lastRepotted', value)} />

            <FormLabel label="Watering routine" />
            <TextInput style={[styles.input, styles.multiInput]} placeholder="Example: Water when top soil feels dry" value={form.wateringRoutine} onChangeText={(value) => updateForm('wateringRoutine', value)} multiline />

            <FormLabel label="Main concern" />
            <View style={styles.pickerWrapper}>
              <Picker selectedValue={form.mainConcern} onValueChange={(value) => updateForm('mainConcern', value)}>
                <Picker.Item label="General assessment" value="General assessment" />
                <Picker.Item label="Styling / pruning" value="Styling / pruning" />
                <Picker.Item label="Yellowing leaves" value="Yellowing leaves" />
                <Picker.Item label="Browning or dieback" value="Browning or dieback" />
                <Picker.Item label="Repotting question" value="Repotting question" />
                <Picker.Item label="Pests or disease" value="Pests or disease" />
              </Picker>
            </View>

            <FormLabel label="Experience level" />
            <View style={styles.segmentRow}>
              {['Beginner', 'Intermediate', 'Advanced'].map((option) => (
                <SegmentButton key={option} label={option} selected={form.experienceLevel === option} onPress={() => updateForm('experienceLevel', option)} />
              ))}
            </View>

            <TouchableOpacity style={styles.primaryButton} onPress={() => setScreen('assessment')}>
              <Text style={styles.primaryButtonText}>Generate Assessment</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {screen === 'assessment' && (
          <ScrollView contentContainerStyle={styles.content}>
            <Header title="Assessment" onBack={() => setScreen('intake')} />

            {photoUri && <Image source={{ uri: photoUri }} style={styles.treeImage} />}

            <AssessmentSection title="Tree Summary" body={assessment.summary} />
            <AssessmentSection title="Likely Species / Confidence" body={assessment.species} />
            <AssessmentSection title="Current Health" body={assessment.health} />
            <AssessmentSection title="Urgency" body={assessment.urgency} warning />
            <AssessmentSection title="Design Potential" body={assessment.design} />
            <AssessmentSection title="Branches to Keep" body={assessment.keep} />
            <AssessmentSection title="Branches to Reduce or Remove" body={assessment.remove} />
            <AssessmentSection title="Wiring Suggestions" body={assessment.wiring} />
            <AssessmentSection title="Core Care" body={assessment.care} />
            <AssessmentSection title="Seasonal Care Plan" body={assessment.seasonalCare} />
            <AssessmentSection title="Risks / What Not To Do Yet" body={assessment.risks} warning />
            <AssessmentSection title="Next 30 Days" body={assessment.next30} />

            <TouchableOpacity style={styles.primaryButton} onPress={selectedTreeId ? saveReassessment : saveTreeFromAssessment}>
              <Text style={styles.primaryButtonText}>{selectedTreeId ? 'Save Reassessment' : 'Save Tree Profile'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryButton} onPress={resetNewAssessment}>
              <Text style={styles.secondaryButtonText}>Assess Another Tree</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {screen === 'treeDetail' && selectedTree && (
          <ScrollView contentContainerStyle={styles.content}>
            <Header title={getTreeName(selectedTree)} onBack={() => setScreen('collection')} />
            {selectedTree.photoUri && <Image source={{ uri: selectedTree.photoUri }} style={styles.treeImage} />}

            <View style={styles.profileCard}>
              <Text style={styles.profileTitle}>{getTreeName(selectedTree)}</Text>
              <Text style={styles.profileLine}>{selectedTree.form.species} • {selectedTree.form.indoorOutdoor}</Text>
              <Text style={styles.profileLine}>Location: {selectedTree.form.location || 'Not provided'}</Text>
              <Text style={styles.profileLine}>Last updated: {formatDate(selectedTree.updatedAt)}</Text>
              <Text style={styles.profileLine}>Health Score: {selectedTree.healthScore || 82}/100</Text>
              <Text style={styles.profileLine}>Trend: {selectedTree.healthTrend || 'Stable'}</Text>
              <Text style={styles.profileLine}>Development Stage: {selectedTree.developmentStage || 'Early Development'}</Text>
            </View>

            <TouchableOpacity style={styles.primaryButton} onPress={() => startReassessment(selectedTree)}>
              <Text style={styles.primaryButtonText}>Reassess This Tree</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryButton} onPress={() => setScreen('journal')}>
              <Text style={styles.secondaryButtonText}>Add Journal Entry</Text>
            </TouchableOpacity>

            <View style={styles.evolutionCard}>
              <Text style={styles.evolutionTitle}>Tree Evolution</Text>
              <Text style={styles.evolutionScore}>{selectedTree.healthScore || 82}/100</Text>
              <Text style={styles.evolutionTrend}>{selectedTree.healthTrend || 'Stable'}</Text>

              <View style={styles.progressBarBackground}>
                <View style={[styles.progressBarFill, { width: `${selectedTree.healthScore || 82}%` }]} />
              </View>

              <Text style={styles.evolutionStage}>{selectedTree.developmentStage || 'Early Development'}</Text>
              <Text style={styles.evolutionMilestone}>Latest Milestone: {selectedTree.milestone || 'Initial Assessment Complete'}</Text>
            </View>

            <Text style={styles.sectionHeading}>Latest Assessment</Text>
            <AssessmentSection title="Current Health" body={selectedTree.assessment.health} />
            <AssessmentSection title="Design Potential" body={selectedTree.assessment.design} />
            <AssessmentSection title="Next 30 Days" body={selectedTree.assessment.next30} />

            <Text style={styles.sectionHeading}>Journal</Text>
            {selectedTree.journal.map((entry) => (
                
              <View key={entry.id} style={styles.journalCard}>
                {entry.photoUri && <Image source={{ uri: entry.photoUri }} style={styles.journalImage} />}
                <Text style={styles.journalDate}>{formatDate(entry.date)}</Text>
                <Text style={styles.journalNote}>{entry.note}</Text>
              </View>
            ))}
          </ScrollView>
        )}

        {screen === 'diagnose' && (
          <ScrollView contentContainerStyle={styles.content}>
            <Header title="Diagnose" onBack={() => (selectedTree ? setScreen('treeDetail') : setScreen('home'))} />

            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.treeImage} />
            ) : (
              <View style={styles.diagnosePhotoPlaceholder}>
                <Text style={styles.diagnosePhotoIcon}>🩺</Text>
                <Text style={styles.diagnosePhotoTitle}>Add a bonsai photo</Text>
                <Text style={styles.diagnosePhotoText}>Take or upload a clear image of foliage, trunk, soil surface, and pot drainage area.</Text>
              </View>
            )}

            <TouchableOpacity style={styles.primaryButton} onPress={chooseDiagnosticPhotoSource}>
              <Text style={styles.primaryButtonText}>{photoUri ? 'Change Diagnosis Photo' : 'Add Diagnosis Photo'}</Text>
            </TouchableOpacity>

            <View style={styles.aiCard}>
              <Text style={styles.aiEyebrow}>PHASE 6B</Text>
              <Text style={styles.moreTitle}>AI Vision Preview</Text>
              <Text style={styles.moreText}>
                {selectedTree
                  ? `AI-ready diagnosis preview for ${getTreeName(selectedTree)}. This uses the tree's saved photo and profile information to simulate the species and health recognition flow.`
                  : 'Phase 8 adds the real AI vision workflow structure: species recognition, health analysis, severity scoring, treatment recommendations, and confidence notes. No paid API is being called yet.'}
              </Text>
            </View>

            {selectedTree && (
              <AssessmentSection
                title="Tree Context"
                body={`${getTreeName(selectedTree)} is saved as ${selectedTree.form.species}. Setting: ${selectedTree.form.indoorOutdoor}. Main concern: ${selectedTree.form.mainConcern}. Last updated: ${formatDate(selectedTree.updatedAt)}.`}
              />
            )}

            <AssessmentSection title="AI Species Recognition" body={generateVisionPreview(form).speciesClues} />
            <AssessmentSection title="AI Health Analysis" body={generateVisionPreview(form).healthReview} />
            <AssessmentSection title="Recommended Treatment" body={generateVisionPreview(form).nextBestAction} warning />
            <AssessmentSection title="Photo Quality Checklist" body={generateVisionPreview(form).photoChecklist} />
            <AssessmentSection title="Confidence Note" body={generateVisionPreview(form).confidenceNote} />

            <TouchableOpacity style={styles.primaryButton} onPress={saveTreeFromAssessment}>
              <Text style={styles.primaryButtonText}>Save Tree Profile</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {screen === 'seasonal' && (
          <ScrollView contentContainerStyle={styles.content}>
            <Header title="Seasonal Advisor" onBack={() => setScreen('home')} />

            <View style={styles.seasonHeroCard}>
              <Text style={styles.seasonEmoji}>🌸</Text>
              <Text style={styles.seasonTitle}>Spring Bonsai Guidance</Text>
              <Text style={styles.seasonIntro}>
                Spring is a high-energy season for many bonsai. This is when roots wake up, buds extend, and structural decisions matter.
              </Text>
            </View>

            <AssessmentSection
              title="Best Work Right Now"
              body="Inspect root health, watch for bud movement, begin controlled fertilizing when growth is active, and plan structural pruning only on vigorous trees."
            />

            <AssessmentSection
              title="Repotting Window"
              body="For many temperate species, early spring is the ideal repotting window, especially as buds begin to swell. Avoid repotting weak or severely stressed trees unless drainage failure is urgent."
            />

            <AssessmentSection
              title="Pruning Guidance"
              body="Light cleanup and planning are generally safe. Heavy pruning should depend on species, vigor, and whether the tree is actively growing. Avoid combining heavy pruning and major root work at the same time."
            />

            <AssessmentSection
              title="Watering Adjustment"
              body="As growth accelerates, water demand increases. Check soil moisture daily, especially on sunny or windy days. Water thoroughly when needed rather than lightly misting the surface."
            />

            <AssessmentSection
              title="What Not To Do"
              body="Do not rush major styling on a weak tree. Do not fertilize immediately after significant root work. Do not assume every species follows the same spring schedule."
              warning
            />
          </ScrollView>
        )}

        {screen === 'more' && (
          <ScrollView contentContainerStyle={styles.content}>
            <Header title="More" onBack={() => setScreen('home')} />

            <View style={styles.moreCard}>
              <Text style={styles.moreTitle}>Coming Soon</Text>
              <Text style={styles.moreText}>Future features planned for this section:</Text>
              <Text style={styles.moreBullet}>• AI species recognition</Text>
              <Text style={styles.moreBullet}>• Pruning overlays</Text>
              <Text style={styles.moreBullet}>• Seasonal reminders</Text>
              <Text style={styles.moreBullet}>• Care calendar</Text>
              <Text style={styles.moreBullet}>• Community showcase</Text>
            </View>
          </ScrollView>
        )}

        {screen === 'journal' && selectedTree && (
          <ScrollView contentContainerStyle={styles.content}>
            <Header title="Add Journal Entry" onBack={() => setScreen('treeDetail')} />
            <Text style={styles.pageIntro}>Add a care note, styling observation, repotting update, or progress photo for {getTreeName(selectedTree)}.</Text>

            {journalPhotoUri && <Image source={{ uri: journalPhotoUri }} style={styles.treeImage} />}

            <TouchableOpacity style={styles.secondaryButton} onPress={addJournalPhoto}>
              <Text style={styles.secondaryButtonText}>{journalPhotoUri ? 'Change Photo' : 'Add Photo'}</Text>
            </TouchableOpacity>

            <FormLabel label="Journal note" />
            <TextInput style={[styles.input, styles.largeInput]} placeholder="Example: Light structural pruning today. Removed crossing shoots and opened the trunk line." value={journalNote} onChangeText={setJournalNote} multiline />

            <TouchableOpacity style={styles.primaryButton} onPress={saveJournalEntry}>
              <Text style={styles.primaryButtonText}>Save Journal Entry</Text>
            </TouchableOpacity>
          </ScrollView>
        )}
              {screen !== 'intake' && (
          <BottomNav
            onHome={() => setScreen('home')}
            onTrees={() => setScreen('collection')}
            onDiagnose={startDiagnosis}
            onCamera={choosePhotoSource}
            onMore={() => setScreen('more')}
            active={screen}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function DashboardButton({
  emoji,
  title,
  subtitle,
  onPress,
}: {
  emoji: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.dashboardButton} onPress={onPress}>
      <Text style={styles.dashboardEmoji}>{emoji}</Text>
      <Text style={styles.dashboardButtonTitle}>{title}</Text>
      <Text style={styles.dashboardButtonSubtitle}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

function BottomNav({
  onHome,
  onTrees,
  onDiagnose,
  onCamera,
  onMore,
  active,
}: {
  onHome: () => void;
  onTrees: () => void;
  onDiagnose: () => void;
  onCamera: () => void;
  onMore: () => void;
  active: Screen;
}) {
  return (
    <View style={styles.bottomNav}>
      <NavButton
        icon="⌂"
        label="Home"
        iconStyle={styles.homeNavIcon}
        active={active === 'home'}
        onPress={onHome}
      />

      <View style={{ marginLeft: -4, marginTop: 1 }}>
      <NavButton
        icon="🌳"
        label="Trees"
        active={active === 'collection' || active === 'treeDetail'}
        onPress={onTrees}
      />
      </View>

      <TouchableOpacity style={styles.cameraNavWrapper} onPress={onCamera}>
        <View style={styles.cameraNavButton}>
          <Text style={styles.cameraNavText}>📷</Text>
        </View>
        
      </TouchableOpacity>

      <View style={{ marginLeft: -3 }}>
      <NavButton
        icon="✚"
        label="Diagnose"
        iconStyle={styles.diagnoseNavIcon}
        active={active === 'diagnose'}
        onPress={onDiagnose}
      />
      </View>

      <NavButton
        icon="⋯"
        label="More"
        active={active === 'more'}
        onPress={onMore}
      />
    </View>
  );
}

function NavButton({
  icon,
  label,
  iconStyle,
  active,
  onPress,
}: {
  icon: string;
  label: string;
  iconStyle?: any;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.navButton} onPress={onPress}>
      <Text style={[styles.navButtonIcon, iconStyle, active && styles.navButtonTextActive]}>
        {icon}
      </Text>
      <Text style={[styles.navButtonText, active && styles.navButtonTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.backButtonText}>‹ Back</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      <View style={styles.headerSpacer} />
    </View>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

function FormLabel({ label }: { label: string }) {
  return <Text style={styles.label}>{label}</Text>;
}

function SegmentButton({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.segmentButton, selected && styles.segmentButtonSelected]}>
      <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

function AssessmentSection({ title, body, warning }: { title: string; body: string; warning?: boolean }) {
  return (
    <View style={[styles.assessmentCard, warning && styles.warningCard]}>
      <Text style={styles.assessmentTitle}>{title}</Text>
      <Text style={styles.assessmentBody}>{body}</Text>
    </View>
  );
}

function generateCareDashboard(trees: BonsaiTree[]) {
  const todayTasks: string[] = [];

  trees.forEach((tree) => {
    const species = tree.form.species || 'bonsai';

    if (!tree.lastWateredAt) {
      todayTasks.push(`${getTreeName(tree)} may need a watering check today.`);
    }

    if (tree.form.mainConcern === 'Yellowing leaves') {
      todayTasks.push(`${getTreeName(tree)} should be monitored for watering balance and light exposure.`);
    }

    if (species === 'Juniper') {
      todayTasks.push(`${getTreeName(tree)} should remain outdoors with strong airflow.`);
    }

    if (species === 'Ficus') {
      todayTasks.push(`${getTreeName(tree)} benefits from bright indoor light and stable warmth.`);
    }
  });

  if (todayTasks.length === 0) {
    todayTasks.push('No urgent bonsai care issues detected today.');
  }

  return {
    summary: `${trees.length} bonsai currently being tracked.`,
    tasks: todayTasks.slice(0, 4),
  };
}

function runMockVisionAnalysis(form: BonsaiForm) {
  const species = form.species || 'Unknown';
  const concern = form.mainConcern || 'General assessment';

  const likelySpecies =
    species === 'Unknown'
      ? [
          { name: 'Chinese Elm', confidence: 68 },
          { name: 'Ficus', confidence: 21 },
          { name: 'Boxwood', confidence: 11 },
        ]
      : [
          { name: species, confidence: 86 },
          { name: 'Similar bonsai species', confidence: 9 },
          { name: 'Unconfirmed', confidence: 5 },
        ];

  let healthStatus = 'No urgent visual issue simulated';
  let severity = 'Low';
  let treatment = 'Continue normal observation, light, watering checks, and weekly progress photos.';

  if (concern === 'Yellowing leaves') {
    healthStatus = 'Possible watering imbalance or light stress';
    severity = 'Medium';
    treatment = 'Check drainage, avoid watering on a fixed schedule, confirm adequate light, and monitor new growth color.';
  }

  if (concern === 'Browning or dieback') {
    healthStatus = 'Possible root stress, dieback, or severe dehydration';
    severity = 'High';
    treatment = 'Pause styling work, inspect soil moisture and root conditions, remove only clearly dead material, and monitor branch flexibility.';
  }

  if (concern === 'Pests or disease') {
    healthStatus = 'Possible pest or fungal issue';
    severity = 'Medium';
    treatment = 'Inspect leaf undersides, branch joints, and soil surface for scale, mites, webbing, spotting, or sticky residue.';
  }

  return {
    likelySpecies,
    healthStatus,
    severity,
    treatment,
    confidenceNote:
      'This is a simulated Phase 8 analysis. The screen is now structured for real AI vision integration, but no paid API is being called yet.',
  };
}

function generateVisionPreview(form: BonsaiForm) {
  const analysis = runMockVisionAnalysis(form);
  const speciesList = analysis.likelySpecies
    .map((item) => `${item.name}: ${item.confidence}% confidence`)
    .join(' • ');

  return {
    speciesClues: `Likely species results: ${speciesList}.`,
    healthReview: `${analysis.healthStatus}. Severity: ${analysis.severity}.`,
    photoChecklist:
      'Use one full-tree photo plus close-ups of foliage, trunk base, soil surface, and any damaged leaves or branches. Avoid harsh shadows, blurry images, or photos taken in very low light.',
    nextBestAction: analysis.treatment,
    confidenceNote: analysis.confidenceNote,
  };
}

function generateAssessment(form: BonsaiForm) {
  const species = form.species || 'Unknown';
  const isOutdoor = form.indoorOutdoor === 'Outdoor';
  const concern = form.mainConcern;
  const currentMonth = new Date().getMonth();

  const season =
    currentMonth <= 1 || currentMonth === 11
      ? 'Winter'
      : currentMonth <= 4
        ? 'Spring'
        : currentMonth <= 7
          ? 'Summer'
          : 'Fall';

  const speciesProfiles: Record<
    string,
    {
      speciesNote: string;
      sunlight: string;
      watering: string;
      design: string;
      seasonal: Record<string, string>;
      warning: string;
    }
  > = {
    Unknown: {
      speciesNote:
        'Species is not confirmed. Treat this as a preliminary assessment until the tree can be identified through leaves, bark, buds, and growth habit.',
      sunlight: 'Provide balanced light and good airflow until the species is confirmed.',
      watering: 'Water based on soil moisture rather than a fixed schedule.',
      design:
        'Select a front that shows the best trunk movement, widest root base, and most natural branch placement. The first styling goal should be clarity, not drama.',
      seasonal: {
        Spring: 'Monitor active growth and avoid major work until the species is confirmed.',
        Summer: 'Watch watering frequency carefully and protect from heat stress.',
        Fall: 'Reduce heavy styling work and prepare for dormancy if this is an outdoor species.',
        Winter: 'Protect stressed roots from temperature extremes.',
      },
      warning: 'Avoid aggressive styling until health and species are clear.',
    },
    Juniper: {
      speciesNote:
        'Juniper is typically an outdoor bonsai. It needs strong light, good airflow, and careful watering. It should not be kept indoors long term.',
      sunlight: 'Full outdoor sun with strong airflow.',
      watering: 'Allow slight drying between watering. Avoid constantly wet roots.',
      design:
        'Juniper often works well in informal upright, slanting, cascade, semi-cascade, and literati designs. Preserve live veins and avoid removing too much foliage at once.',
      seasonal: {
        Spring: 'Good season for structural planning and controlled pruning.',
        Summer: 'Protect from extreme afternoon heat while maintaining airflow.',
        Fall: 'Reduce aggressive work and prepare for winter dormancy.',
        Winter: 'Protect roots from severe freeze but keep the tree outdoors.',
      },
      warning: 'Never keep junipers indoors long term.',
    },
    Ficus: {
      speciesNote:
        'Ficus is one of the better indoor bonsai candidates. It prefers bright light, warmth, and consistent but not soggy soil moisture.',
      sunlight: 'Bright indirect light or strong grow lights.',
      watering: 'Keep evenly moist but never soggy.',
      design:
        'Ficus is well suited to informal upright, banyan, root-over-rock, and broom styles. It can usually tolerate stronger pruning when healthy and warm.',
      seasonal: {
        Spring: 'Excellent growth period for shaping and pruning.',
        Summer: 'Can tolerate growth management when healthy and warm.',
        Fall: 'Reduce fertilizer gradually as growth slows.',
        Winter: 'Protect from cold drafts and dry indoor heat.',
      },
      warning: 'Low indoor light is the most common ficus issue.',
    },
    Boxwood: {
      speciesNote:
        'Boxwood can work well as bonsai because of its small leaves, dense branching, and old bark character. It usually responds best to gradual structural pruning.',
      sunlight: 'Bright outdoor light with some protection during harsh heat.',
      watering: 'Keep evenly moist with excellent drainage.',
      design:
        'Boxwood often lends itself to informal upright, clump, broom, or old-tree styles. Favor gradual thinning to reveal trunk line and primary branch structure.',
      seasonal: {
        Spring: 'Good time for cleanup and careful structural decisions.',
        Summer: 'Avoid overworking during heat stress.',
        Fall: 'Good time to evaluate structure after the growing season.',
        Winter: 'Protect shallow roots from severe cold.',
      },
      warning: 'Avoid removing too much interior foliage at once.',
    },
    'Chinese Elm': {
      speciesNote:
        'Chinese elm is a strong bonsai species with fine branching potential. It can tolerate pruning well when healthy and actively growing.',
      sunlight: 'Bright light outdoors or very bright indoor conditions if grown inside.',
      watering: 'Water thoroughly when the upper soil begins to dry.',
      design:
        'Chinese elm is flexible for informal upright, broom, and naturalistic deciduous styles.',
      seasonal: {
        Spring: 'Excellent time for growth management and refinement.',
        Summer: 'Continue pruning strong shoots if the tree is vigorous.',
        Fall: 'Reduce fertilizer and prepare for seasonal slowdown.',
        Winter: 'Allow dormancy if grown outdoors in a suitable climate.',
      },
      warning: 'Do not let the root ball dry completely during active growth.',
    },
    'Japanese Maple': {
      speciesNote:
        'Japanese maple is prized for leaf shape and seasonal color. It requires careful pruning timing and protection from harsh afternoon sun and wind.',
      sunlight: 'Morning sun with afternoon protection.',
      watering: 'Maintain consistent moisture with excellent drainage.',
      design:
        'Japanese maple works well in elegant informal upright, broom, and naturalistic deciduous forms.',
      seasonal: {
        Spring: 'Monitor vigorous new growth carefully.',
        Summer: 'Protect delicate foliage from scorching.',
        Fall: 'Excellent season for structural evaluation.',
        Winter: 'Allow dormancy while protecting shallow roots.',
      },
      warning: 'Avoid heavy pruning during peak summer heat.',
    },
    Pine: {
      speciesNote:
        'Pine bonsai care is technique-specific. Avoid heavy pruning unless the seasonal timing and species-specific candle or needle work are understood.',
      sunlight: 'Full outdoor sun and strong airflow.',
      watering: 'Water deeply, then allow the soil to begin drying before watering again.',
      design:
        'Pines often suit informal upright, slanting, literati, and rugged old-tree designs.',
      seasonal: {
        Spring: 'Do not apply generic pruning rules. Pine timing depends on the specific pine type.',
        Summer: 'Monitor candle and needle strength carefully.',
        Fall: 'Good time for some wiring if the tree is vigorous.',
        Winter: 'Protect roots while maintaining dormancy.',
      },
      warning: 'Incorrect pine work can weaken the tree for multiple seasons.',
    },
    Other: {
      speciesNote:
        'Species-specific guidance is limited until the tree is identified. Use conservative pruning and focus first on health and vigor.',
      sunlight: 'Provide balanced light and good airflow.',
      watering: 'Water according to soil moisture and drainage.',
      design:
        'Choose a design that follows the existing trunk movement and branch structure.',
      seasonal: {
        Spring: 'Monitor active growth closely.',
        Summer: 'Watch watering frequency carefully.',
        Fall: 'Reduce heavy work and prepare for seasonal slowdown.',
        Winter: 'Protect stressed roots from temperature extremes.',
      },
      warning: 'Avoid aggressive work until the species is confirmed.',
    },
  };

  const profile = speciesProfiles[species] || speciesProfiles.Other;

  let healthStatus = 'Stable';
  let urgency = 'Low';
  let diagnosis = 'No severe stress indicators were selected. Continue observing vigor, soil moisture, light exposure, and new growth.';

  if (concern === 'Yellowing leaves') {
    healthStatus = 'Moderate Stress';
    urgency = 'Medium';
    diagnosis = 'Yellowing often indicates watering imbalance, low light, nutrient deficiency, or seasonal transition.';
  }

  if (concern === 'Browning or dieback') {
    healthStatus = 'Potentially Serious';
    urgency = 'High';
    diagnosis = 'Browning or branch dieback may indicate root stress, fungal issues, severe watering problems, winter damage, or loss of vigor.';
  }

  if (concern === 'Pests or disease') {
    healthStatus = 'Monitoring Required';
    urgency = 'Medium';
    diagnosis = 'Inspect carefully for mites, aphids, scale insects, fungal spotting, webbing, sticky residue, or weak growth patterns.';
  }

  if (concern === 'Repotting question') {
    healthStatus = 'Timing Sensitive';
    urgency = 'Medium';
    diagnosis = 'Repotting depends on season, species, drainage, root congestion, and overall vigor. Avoid root work on a weak tree unless drainage failure is severe.';
  }

  const seasonalCare = profile.seasonal[season] || 'Continue balanced seasonal care.';

  const nextActions = [
    `Current season: ${season}. ${seasonalCare}`,
    `Light: ${profile.sunlight}`,
    `Watering: ${profile.watering}`,
  ];

  if (urgency === 'High') {
    nextActions.unshift('Avoid heavy pruning, wiring, or repotting until stress stabilizes.');
  }

  return {
    summary: `${species} bonsai assessment. Current season: ${season}. Location: ${form.location || 'not provided'}. Setting: ${form.indoorOutdoor}. Main concern: ${form.mainConcern}.`,
    species: profile.speciesNote,
    health: `${healthStatus}. ${diagnosis}`,
    urgency: `Urgency Level: ${urgency}`,
    design: profile.design,
    keep: 'Keep branches that reinforce trunk movement, create depth, or help the tree recover vigor. Preserve enough foliage to maintain strength, especially if the tree is older or recently stressed.',
    remove: 'Consider reducing crossing branches, inward-growing shoots, weak dangling growth, and congested clusters. Remove heavy branches gradually if their removal would leave large scars or reduce too much foliage.',
    wiring: 'Wire only flexible branches and check often for bite marks. Use wiring to place branches into natural, slightly downward or outward positions rather than forcing sharp bends.',
    care: `${profile.sunlight} ${profile.watering}`,
    seasonalCare,
    risks: profile.warning,
    next30: nextActions.join(' '),
  };
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getTreeName(tree: BonsaiTree) {
  return tree.form.nickname.trim() || `${tree.form.species} Bonsai`;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f6f3ec' },
  container: { flex: 1 },
  newHomeContent: {
    flex: 1,
    backgroundColor: '#000000',
    paddingBottom: 0,
  },
  heroSection: {
    height: 300,
    position: 'relative',
  },
  heroBackgroundImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  content: { padding: 20, paddingBottom: 48 },
  heroBackgroundCircleOne: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: '#dde6d9',
    top: -70,
    right: -90,
  },
  heroBackgroundCircleTwo: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#edf2ea',
    bottom: -80,
    left: -100,
  },
  heroLeafAccent: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 40,
    backgroundColor: '#c8d7c3',
    top: 130,
    left: -30,
    transform: [{ rotate: '18deg' }],
  },
  heroCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 34,
    padding: 26,
    borderWidth: 1,
    borderColor: '#e5dece',
  },
  brandMark: {
    width: 92,
    height: 92,
    borderRadius: 32,
    backgroundColor: '#233b2a',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 22,
  },
  brandMarkText: { color: '#f6f3ec', fontSize: 42, fontWeight: '700' },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '800', color: '#1e2d22', textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 17, lineHeight: 25, color: '#526056', textAlign: 'center', marginBottom: 28 },
  primaryButton: { backgroundColor: '#233b2a', paddingVertical: 16, paddingHorizontal: 20, borderRadius: 18, alignItems: 'center', marginTop: 18 },
  primaryButtonText: { color: '#ffffff', fontSize: 17, fontWeight: '700' },
  secondaryButton: { borderColor: '#233b2a', borderWidth: 1.5, paddingVertical: 16, paddingHorizontal: 20, borderRadius: 18, alignItems: 'center', marginTop: 14, backgroundColor: '#ffffff' },
  secondaryButtonText: { color: '#233b2a', fontSize: 17, fontWeight: '700' },
  ghostButton: { paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  ghostButtonText: { color: '#233b2a', fontSize: 12, fontWeight: '800' },
  infoCard: { backgroundColor: '#ffffff', borderRadius: 22, padding: 18, marginTop: 30, borderWidth: 1, borderColor: '#e5dece' },
  infoTitle: { fontSize: 16, fontWeight: '800', color: '#1e2d22', marginBottom: 6 },
  infoText: { fontSize: 14, lineHeight: 21, color: '#526056' },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, marginTop: 14 },
  backButton: { width: 80 },
  backButtonText: { color: '#233b2a', fontSize: 17, fontWeight: '700' },
  headerTitle: { flex: 1, textAlign: 'center', color: '#1e2d22', fontSize: 20, fontWeight: '800' },
  headerSpacer: { width: 80 },
  treeImage: { width: '100%', height: 330, borderRadius: 24, marginBottom: 22, backgroundColor: '#ded8c8' },
  label: { fontSize: 14, fontWeight: '800', color: '#314636', marginBottom: 8, marginTop: 14 },
  input: { backgroundColor: '#ffffff', borderRadius: 16, borderWidth: 1, borderColor: '#ded8c8', padding: 14, fontSize: 16, color: '#1e2d22' },
  multiInput: { minHeight: 86, textAlignVertical: 'top' },
  largeInput: { minHeight: 170, textAlignVertical: 'top' },
  pickerWrapper: { backgroundColor: '#ffffff', borderRadius: 16, borderWidth: 1, borderColor: '#ded8c8', overflow: 'hidden' },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segmentButton: { flex: 1, backgroundColor: '#ffffff', borderRadius: 16, borderWidth: 1, borderColor: '#ded8c8', paddingVertical: 13, alignItems: 'center' },
  segmentButtonSelected: { backgroundColor: '#233b2a', borderColor: '#233b2a' },
  segmentText: { color: '#526056', fontSize: 14, fontWeight: '700' },
  segmentTextSelected: { color: '#ffffff' },
  assessmentCard: { backgroundColor: '#ffffff', borderRadius: 22, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: '#e5dece' },
  warningCard: { backgroundColor: '#fff8e5', borderColor: '#e7c873' },
  assessmentTitle: { fontSize: 17, fontWeight: '900', color: '#1e2d22', marginBottom: 8 },
  assessmentBody: { fontSize: 15, lineHeight: 23, color: '#526056' },
  treeListCard: { backgroundColor: '#ffffff', borderRadius: 22, padding: 12, marginBottom: 14, flexDirection: 'row', borderWidth: 1, borderColor: '#e5dece' },
  treeThumb: { width: 86, height: 86, borderRadius: 18, backgroundColor: '#ded8c8' },
  treeThumbPlaceholder: { width: 86, height: 86, borderRadius: 18, backgroundColor: '#ded8c8' },
  treeListText: { flex: 1, paddingLeft: 14, justifyContent: 'center' },
  treeListTitle: { fontSize: 18, color: '#1e2d22', fontWeight: '900', marginBottom: 4 },
  treeListSubtitle: { fontSize: 14, color: '#526056', fontWeight: '700', marginBottom: 4 },
  treeListMeta: { fontSize: 13, color: '#7a827b' },
  emptyState: { backgroundColor: '#ffffff', borderRadius: 22, padding: 24, borderWidth: 1, borderColor: '#e5dece', marginTop: 20 },
  emptyTitle: { fontSize: 20, color: '#1e2d22', fontWeight: '900', marginBottom: 8 },
  emptyBody: { fontSize: 15, lineHeight: 23, color: '#526056' },
  profileCard: { backgroundColor: '#ffffff', borderRadius: 22, padding: 18, marginBottom: 4, borderWidth: 1, borderColor: '#e5dece' },
  profileTitle: { fontSize: 24, fontWeight: '900', color: '#1e2d22', marginBottom: 8 },
  profileLine: { fontSize: 15, color: '#526056', lineHeight: 23 },
  sectionHeading: { fontSize: 16, color: '#1e2d22', fontWeight: '900', marginTop: 28, marginBottom: 12 },
  journalCard: {
    backgroundColor: '#f4f0e8',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  journalDate: {
    color: '#6b776b',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  journalNote: {
    fontSize: 14,
    lineHeight: 20,
    color: '#314636',
    fontWeight: '700',
  },
  evolutionCard: {
    backgroundColor: '#4f5a4f',
    borderRadius: 24,
    padding: 20,
    marginTop: 18,
    marginBottom: 18,
  },
  evolutionTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 8,
  },
  evolutionScore: {
    color: '#ffffff',
    fontSize: 42,
    fontWeight: '900',
  },
  evolutionTrend: {
    color: '#d8e7d1',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  progressBarBackground: {
    width: '100%',
    height: 14,
    borderRadius: 8,
    backgroundColor: '#2b342b',
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#7cc576',
    borderRadius: 8,
  },
  evolutionStage: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  evolutionMilestone: {
    color: '#f0f0f0',
    fontSize: 14,
    lineHeight: 20,
  },
  todayDashboardCard: {
    backgroundColor: '#5b5b5b',
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#6f6f6f',
  },
  todayDashboardTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 10,
  },
  todayTaskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  todayTaskDot: {
    color: '#d8e7d1',
    fontSize: 16,
    marginRight: 6,
    marginTop: -1,
  },
  todayTaskText: {
    flex: 1,
    color: '#f2f2f2',
    fontSize: 13,
    lineHeight: 18,
  },
  dashboardCard: {
    backgroundColor: '#5f5f5f',
    marginHorizontal: 14,
    marginTop: -30,
    borderRadius: 24,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  dashboardHeading: {
    color: '#ffffff',
    fontWeight: '900',
    fontSize: 16,
    marginBottom: 10,
  },
  dashboardGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  dashboardButton: {
    flex: 1,
    backgroundColor: '#f2eee6',
    borderRadius: 18,
    paddingVertical: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    minHeight: 103,
  },
  dashboardEmoji: {
    fontSize: 25,
    marginBottom: 5,
  },
  dashboardButtonTitle: {
    color: '#111111',
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 5,
    textAlign: 'center',
  },
  dashboardButtonSubtitle: {
    color: '#222222',
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 14,
  },
  tipCardCompact: {
    backgroundColor: '#5f5f5f',
    marginHorizontal: 14,
    marginTop: 5,
    borderRadius: 22,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipEmoji: {
    fontSize: 24,
    marginRight: 14,
    marginLeft: 8,
  },
  tipTextWrap: {
    flex: 1,
  },
  tipHeading: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 2,
  },
  tipText: {
    fontSize: 13,
    lineHeight: 18,
    color: '#f2f2f2',
  },
  tipArrow: {
    fontSize: 36,
    color: '#f3efe5',
    paddingLeft: 8,
  },
  journalImage: {
    width: '100%',
    height: 180,
    borderRadius: 14,
    marginTop: 10,
  },
  diagnosePhotoPlaceholder: {
    backgroundColor: '#4f5a4f',
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  diagnosePhotoIcon: {
    fontSize: 42,
    marginBottom: 10,
  },
  diagnosePhotoTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 6,
  },
  diagnosePhotoText: {
    color: '#f2f2f2',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  aiCard: {
    backgroundColor: '#5a655a',
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
  },
  aiEyebrow: {
    color: '#d8e7d1',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  moreCard: {
    backgroundColor: '#5a655a',
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
  },
  moreTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 10,
  },
  moreText: {
    color: '#f2f2f2',
    fontSize: 14,
    lineHeight: 22,
  },
  moreBullet: {
    color: '#f2f2f2',
    fontSize: 15,
    lineHeight: 28,
    fontWeight: '700',
  },
  seasonHeroCard: {
    backgroundColor: '#5a655a',
    borderRadius: 24,
    padding: 20,
    marginBottom: 18,
  },
  seasonEmoji: {
    fontSize: 34,
    marginBottom: 10,
  },
  seasonTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 8,
  },
  seasonIntro: {
    color: '#f2f2f2',
    fontSize: 15,
    lineHeight: 24,
  },
  pageIntro: {
    color: '#d8e7d1',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
  },
  bottomNav: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 34,
    height: 78,
    backgroundColor: '#1f1f1f',
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#2d2d2d',
  },
  navButton: {
    height: 58,
    width: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonIcon: {
    color: '#f3efe5',
    fontSize: 22,
    lineHeight: 24,
    marginBottom: 3,
  },
  navButtonText: {
    color: '#f3efe5',
    fontWeight: '800',
    fontSize: 13,
    lineHeight: 15,
    textAlign: 'center',
  },
  navButtonTextActive: {
    color: '#7fb3ff',
    fontWeight: '900',
  },
  homeNavIcon: {
    color: '#2f6fe4',
    fontSize: 31,
    lineHeight: 32,
    fontWeight: '900',
    marginBottom: -1,
  },
  diagnoseNavIcon: {
    color: '#c53a32',
    fontSize: 25,
    lineHeight: 26,
    fontWeight: '900',
  },
  cameraNavWrapper: {
    height: 70,
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -2,
  },
  cameraNavButton: {
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#466d3f',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    borderWidth: 2,
    borderColor: '#f3efe5',
  },
  cameraNavText: {
    color: '#ffffff',
    fontSize: 26,
    lineHeight: 28,
  },
  cameraNavLabel: {
    color: '#f3efe5',
    fontWeight: '800',
    fontSize: 13,
    lineHeight: 15,
    marginTop: 2,
    textAlign: 'center',
  },
});
