import {
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { RootLayout } from './root-layout'
import { AuthPage } from '../pages/auth-page'
import { BookmarksPage } from '../pages/bookmarks-page'
import { FeedPage } from '../pages/feed-page'
import { MessagesPage } from '../pages/messages-page'
import { NetworkPage } from '../pages/network-page'
import { NotificationsPage } from '../pages/notifications-page'
import { ProfilePage } from '../pages/profile-page'
import { SearchPage } from '../pages/search-page'
import { SpacesPage } from '../pages/spaces-page'
import { ArticleEditorPage } from '../pages/article-editor-page'
import { buildProfileSearch } from '../shared/lib/profile-search'

const rootRoute = createRootRoute({
  component: RootLayout,
})

const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth',
  component: AuthPage,
})

const feedRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: FeedPage,
})

const bookmarksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/bookmarks',
  component: BookmarksPage,
})

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/profile',
  validateSearch: (search: Record<string, unknown>) => buildProfileSearch({
    userId: typeof search.userId === 'string' ? search.userId : undefined,
    displayName: typeof search.displayName === 'string' ? search.displayName : undefined,
    firstName: typeof search.firstName === 'string' ? search.firstName : undefined,
    lastName: typeof search.lastName === 'string' ? search.lastName : undefined,
    email: typeof search.email === 'string' ? search.email : undefined,
    avatarUrl: typeof search.avatarUrl === 'string' ? search.avatarUrl : undefined,
    bio: typeof search.bio === 'string' ? search.bio : undefined,
    address: typeof search.address === 'string' ? search.address : undefined,
  }),
  component: ProfilePage,
})

const networkRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/network',
  component: NetworkPage,
})

const messagesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/messages',
  component: MessagesPage,
})

const notificationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/notifications',
  component: NotificationsPage,
})

const searchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/search',
  component: SearchPage,
})

const spacesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/spaces',
  component: SpacesPage,
})

const articleEditorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/article/new',
  component: ArticleEditorPage,
})

const routeTree = rootRoute.addChildren([
  authRoute,
  feedRoute,
  bookmarksRoute,
  profileRoute,
  networkRoute,
  messagesRoute,
  notificationsRoute,
  searchRoute,
  spacesRoute,
  articleEditorRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
