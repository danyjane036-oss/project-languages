import { createBrowserRouter, RouterProvider } from 'react-router'
import { Layout } from './components/Layout'
import Home from './pages/Home'
import JaOverview from './pages/JaOverview'
import JaLesson from './pages/JaLesson'
import KanjiPage from './pages/KanjiPage'
import VocabPage from './pages/VocabPage'
import WritingPage from './pages/WritingPage'
import KeigoPage from './pages/ja/KeigoPage'
import JitadouPage from './pages/ja/JitadouPage'
import SimilarPage from './pages/ja/SimilarPage'
import MapCountryPage from './pages/ja/MapCountryPage'
import MapCityPage from './pages/ja/MapCityPage'
import MapAreaPage from './pages/ja/MapAreaPage'
import ListeningPage from './pages/ListeningPage'
import SettingsPage from './pages/SettingsPage'
import AccountPage from './pages/AccountPage'
import EnOverview from './pages/en/EnOverview'
import EnWeek from './pages/en/EnWeek'
import EnVocabulary from './pages/en/EnVocabulary'
import EnGrammar from './pages/en/EnGrammar'
import Placeholder from './pages/Placeholder'
import ZhOverview from './pages/zh/ZhOverview'
import ZhPinyin, { ZhPractice } from './pages/zh/ZhPinyin'
import ZhRadicals from './pages/zh/ZhRadicals'
import ZhLesson from './pages/zh/ZhLesson'
import HanziPage from './pages/zh/HanziPage'

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'ja', element: <JaOverview /> },
      { path: 'ja/lesson/:level/:num', element: <JaLesson /> },
      { path: 'ja/kanji/:char', element: <KanjiPage /> },
      { path: 'ja/writing', element: <WritingPage /> },
      { path: 'ja/listening', element: <ListeningPage /> },
      { path: 'ja/keigo', element: <KeigoPage /> },
      { path: 'ja/jitadou', element: <JitadouPage /> },
      { path: 'ja/similar', element: <SimilarPage /> },
      { path: 'ja/similar/:level', element: <SimilarPage /> },
      { path: 'ja/map', element: <MapCountryPage /> },
      { path: 'ja/map/:city', element: <MapCityPage /> },
      { path: 'ja/map/:city/:area', element: <MapAreaPage /> },
      { path: 'vocab', element: <VocabPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'account', element: <AccountPage /> },
      { path: 'en', element: <EnOverview /> },
      { path: 'en/week/:n', element: <EnWeek /> },
      { path: 'en/vocabulary', element: <EnVocabulary /> },
      { path: 'en/grammar', element: <EnGrammar /> },
      { path: 'zh', element: <ZhOverview /> },
      { path: 'zh/pinyin', element: <ZhPinyin /> },
      { path: 'zh/pinyin/:n', element: <ZhPinyin /> },
      { path: 'zh/radicals/:n', element: <ZhRadicals /> },
      { path: 'zh/practice', element: <ZhPractice /> },
      { path: 'zh/lesson/:n', element: <ZhLesson /> },
      { path: 'zh/hanzi/:char', element: <HanziPage /> },
      { path: '*', element: <Placeholder lang="404" /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
