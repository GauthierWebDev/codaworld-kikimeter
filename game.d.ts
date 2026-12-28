// Tout ce que le jeu donne à un plugin. Ce fichier ne sert qu'à votre éditeur.

/**
 * Tout ce qu'un plugin peut faire dans CodaWorld. Le jeu le lui donne sous le nom `game`.
 *
 * Un plugin tourne à part : ni page web, ni fichier, ni réseau. Il lit ce que le joueur voit, décrit ce qu'il veut
 * montrer, et le jeu le dessine. Une action dans le jeu demande toujours un clic du joueur.
 */
export interface Game {
  /** La version du jeu, comme « 0.5.0 ». */
  readonly version: string
  readonly plugin: { readonly id: string; readonly title: string }

  /**
   * Suit une partie de ce que voit le joueur : `listener` reçoit sa valeur tout de suite, puis à chaque changement.
   * Renvoie de quoi arrêter.
   */
  watch<Name extends keyof State>(name: Name, listener: (value: State[Name]) => void): Stop
  /** Écoute ce qui se passe. Renvoie de quoi arrêter. */
  on<Name extends keyof Events>(name: Name, listener: (value: Events[Name]) => void): Stop

  readonly ui: Interface
  readonly view: Views
  readonly map: Maps
  readonly ground: Ground
  readonly actions: Actions
  readonly storage: Storage
}

export type Stop = () => void

// ------------------------------------------------------------------ Ce qu'on lit

/** Ce que voit le joueur. Rien de ce que le jeu lui cache n'y est : pendant un combat, l'issue reste inconnue. */
export interface State {
  readonly hero: Hero
  readonly place: Place
  readonly inventory: Inventory
  readonly quests: Quests
  /** Null sans groupe. */
  readonly party: readonly PartyMember[] | null
  /** Null sans guilde. */
  readonly guild: Guild | null
  readonly nearby: Nearby
  /** Null hors d'un combat. */
  readonly battle: Battle | null
  /** Les adversaires déjà rencontrés, et seulement ce qu'on a découvert d'eux. */
  readonly bestiary: readonly Foe[]
  readonly achievements: readonly Achievement[]
  readonly portals: Portals
  readonly screen: Screen
}

/** Les caractéristiques, par nom : `health`, `actionPoints`, `movementPoints`, `initiative`, `critical`, `power`, `logic`, `system`, `data`. */
export type Stats = Readonly<Record<string, number>>

export interface Hero {
  readonly name: string
  readonly level: number
  readonly calling: { readonly id: string; readonly name: string }
  readonly title: string | null
  /** `needed` est null au niveau maximal. */
  readonly xp: { readonly total: number; readonly done: number; readonly needed: number | null }
  readonly health: number
  readonly maxHealth: number
  readonly coins: number
  readonly stats: Stats
  /** Le niveau de chaque métier exercé. */
  readonly crafts: Readonly<Record<string, number>>
}

export interface Place {
  readonly zone: string
  readonly name: string
  /** En cases du monde. Nord en haut : `z` augmente vers le sud. */
  readonly x: number
  readonly z: number
  readonly isInDungeon: boolean
  /** Vrai la nuit. */
  readonly isNight: boolean
}

export interface Item {
  /** L'exemplaire : deux objets du même nom peuvent avoir des valeurs différentes. */
  readonly copy: string
  readonly id: string
  readonly name: string
  readonly type: string
  readonly rarity: 'common' | 'rare'
  readonly level: number | null
  readonly count: number
  readonly effects: Stats
}

export interface Inventory {
  readonly items: readonly Item[]
  /** Ce que porte le héros, par emplacement. */
  readonly equipment: Readonly<Record<string, Item>>
  /** Les noms de ses tenues enregistrées. */
  readonly presets: readonly string[]
}

export interface Quests {
  readonly active: readonly {
    readonly id: string
    readonly title: string
    /** Ce que demande l'étape en cours. */
    readonly step: string
    readonly count: number
  }[]
  readonly done: readonly string[]
}

export interface PartyMember {
  readonly name: string
  readonly level: number
  readonly isOnline: boolean
  /** Null quand on ne sait pas où il est. */
  readonly spot: Spot | null
}

export interface Guild {
  readonly name: string
  readonly members: readonly { readonly name: string; readonly level: number; readonly isOnline: boolean }[]
}

export interface Spot {
  readonly x: number
  readonly z: number
}

/** Ce qui se tient autour du héros, à portée de vue. */
export interface Nearby {
  readonly heroes: readonly (Spot & {
    readonly name: string
    readonly level: number
    readonly guild: string | null
    readonly title: string | null
  })[]
  readonly groups: readonly (Spot & {
    readonly id: string
    readonly foes: readonly { readonly id: string; readonly name: string; readonly level: number }[]
  })[]
}

export interface Battle {
  /** Contre des monstres, contre un joueur dans l'arène, ou un essai depuis l'éditeur. */
  readonly kind: 'battle' | 'duel' | 'training'
  readonly round: number
  /** Celui dont c'est le tour. */
  readonly active: string | null
  /** La taille du damier, en cases. */
  readonly columns: number
  readonly rows: number
  readonly fighters: readonly Fighter[]
  readonly isOver: boolean
}

export interface Fighter {
  readonly id: string
  readonly name: string
  readonly kind: 'hero' | 'monster' | 'companion' | 'structure' | 'decoy'
  readonly level: number
  /** 1 : le camp du héros. */
  readonly team: number
  readonly health: number
  readonly maxHealth: number
  /** Sa case sur le damier. Null une fois à terre. */
  readonly cell: Cell | null
  readonly effects: readonly { readonly kind: string; readonly value: number; readonly turns: number }[]
}
export type Cell = readonly [column: number, row: number]

export interface Foe {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly rank: 'common' | 'epic' | 'boss'
  readonly zone: string
  /** Combien de fois on l'a battu. */
  readonly beaten: number
  /** Null tant qu'on ne l'a pas découvert. */
  readonly skills: readonly string[] | null
  readonly stats: Stats | null
  readonly resistances: Stats | null
  readonly loot: readonly { readonly id: string; readonly name: string; readonly chance: number }[] | null
}

export interface Achievement {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly points: number
  /** Quand il a été accompli, en millisecondes. Null : pas encore. */
  readonly doneAt: number | null
  /** Null pour un exploit, qui se réussit en un combat. */
  readonly progress: { readonly count: number; readonly goal: number } | null
}

export interface Portals {
  readonly isOpen: boolean
  /** Quand les portails se ferment, ou quand les suivants s'ouvrent, en millisecondes. */
  readonly changesAt: number
  readonly portals: readonly (Spot & { readonly name: string; readonly rank: string; readonly level: number })[]
}

/** La fenêtre du jeu, en pixels d'interface, et les couleurs du thème en cours. */
export interface Screen {
  readonly width: number
  readonly height: number
  readonly colors: Readonly<Record<string, string>>
}

/** Ce qui se passe. */
export interface Events {
  /** Une ligne de discussion, les nôtres comprises. */
  readonly chat: {
    readonly channel: 'near' | 'world' | 'party' | 'guild' | 'whisper'
    readonly from: string
    readonly to: string | null
    readonly text: string
    readonly at: number
  }
  /** Une annonce du jeu : quête, niveau, haut-fait… */
  readonly notice: { readonly kind: string; readonly title: string; readonly detail: string }
  /** Ce qui vient de se jouer dans le combat, au moment où le joueur le voit. */
  readonly battleEvent: BattleEvent
  /** Le combat est fini et son bilan s'affiche, ou le joueur l'a quitté avant. */
  readonly battleEnd: {
    readonly hasWon: boolean
    readonly rounds: number
    readonly xp: number
    readonly coins: number
    readonly items: readonly { readonly id: string; readonly name: string; readonly count: number }[]
  }
}

export interface BattleEvent {
  readonly round: number
  /** Celui qui agit. Pour des dégâts, celui qui les cause, même par un poison pendant le tour d'un autre. */
  readonly by: string
  /** `damage`, `heal`, `skill`, `move`, `effect`, `death`… */
  readonly type: string
  /** Celui qui le subit, quand il y en a un. */
  readonly entity: string | null
  /** Les dégâts ou les soins. */
  readonly amount: number | null
  /** La compétence lancée. */
  readonly skill: string | null
}

// ------------------------------------------------------------------ Ce qu'on montre

/** Fenêtres, panneaux, boutons, menus. Redonner le même `id` remplace ce qu'il montrait. */
export interface Interface {
  /** Une fenêtre, comme celles du jeu : on la déplace, on l'agrandit, Échap la ferme. Fermée au départ. */
  window(id: string, options: WindowOptions): WindowHandle
  /** Un panneau posé sur l'écran. Le joueur le range avec le reste, dans « Modifier l'interface ». */
  panel(id: string, options: PanelOptions): PanelHandle
  /** Un bouton dans la barre d'icônes. */
  button(id: string, options: ButtonOptions): Handle<ButtonOptions>
  /** Une entrée dans un menu du jeu. */
  menu<Target extends keyof MenuTargets>(target: Target, entry: MenuEntry<MenuTargets[Target]>): Stop
  /** Ajoute une ligne aux bulles des objets et aux pages du bestiaire, par identifiant. Remplace les précédentes. */
  notes(notes: { readonly items?: Notes; readonly foes?: Notes }): void
  /** Cache des éléments du jeu, pour les remplacer par les vôtres. Remplace la liste précédente. */
  hide(elements: readonly ScreenElement[]): void
  /** Une annonce au milieu de l'écran. */
  notice(title: string, detail?: string): void
  /** Ouvre ou ferme une fenêtre du jeu. */
  open(window: GameWindow): void
  close(window: GameWindow): void
}

export interface Handle<Options> {
  /** Change une partie des options. */
  update(options: Partial<Options>): void
  remove(): void
}
export interface WindowHandle extends Handle<WindowOptions> {
  open(): void
  close(): void
  toggle(): void
}
export interface PanelHandle extends Handle<PanelOptions> {
  show(): void
  hide(): void
}

export interface WindowOptions {
  readonly title: string
  readonly view: View
  /** En pixels d'interface, de 200 à 1000. 420 si l'on n'en dit rien. */
  readonly width?: number
}
export interface PanelOptions {
  /** Son nom dans « Modifier l'interface ». */
  readonly title: string
  readonly view: View
  /** Sa place de départ. */
  readonly place?:
  | 'top-left'
  | 'top'
  | 'top-right'
  | 'left'
  | 'center'
  | 'right'
  | 'bottom-left'
  | 'bottom'
  | 'bottom-right'
  /** En pixels d'interface, de 60 à 800. 240 si l'on n'en dit rien. */
  readonly width?: number
  /** Quand il se montre. Partout si l'on n'en dit rien. */
  readonly during?: readonly ('exploration' | 'dungeon' | 'battle')[]
  /** Sans cadre ni fond. */
  readonly isBare?: boolean
}
export interface ButtonOptions {
  readonly title: string
  /** Une icône du jeu (`COIN`, `menu-map`…), ou une image PNG de votre dépôt (`images/logo.png`). */
  readonly icon: string
  /** Un nombre ou un mot court, dans son coin. */
  readonly badge?: string | number
  readonly onClick: () => void
}
export interface MenuEntry<Target> {
  readonly label: string
  readonly onClick: (target: Target) => void
}
export interface MenuTargets {
  /** Le menu d'un autre joueur. */
  readonly player: { readonly name: string }
  /** Le menu d'Échap. */
  readonly game: null
}
export type Notes = Readonly<Record<string, string>>

export type ScreenElement =
  | 'minimap' | 'quests' | 'dungeon' | 'hotbar' | 'actions' | 'chat' | 'arrival' | 'notices' | 'frameRate'
  | 'turn' | 'roster' | 'log' | 'playback' | 'tactical' // prettier-ignore
export type GameWindow =
  | 'sheet' | 'grimoire' | 'callings' | 'inventory' | 'jobs' | 'journal' | 'bestiary' | 'achievements' | 'map'
  | 'portals' | 'album' | 'chat' | 'party' | 'social' | 'guild' | 'arena' | 'plugins' // prettier-ignore

export type Tone = 'normal' | 'muted' | 'gold' | 'cyan' | 'red' | 'green'
type Child = View | string | number | null | false

/** De quoi composer une fenêtre ou un panneau. Le jeu les dessine, dans les couleurs du thème. */
export interface Views {
  text(content: string | number, options?: { tone?: Tone; size?: 'small' | 'normal' | 'large' }): View
  /** Côte à côte. `spread` pousse le dernier à droite. */
  row(children: readonly Child[], options?: { spread?: boolean }): View
  /** L'un sous l'autre. */
  column(children: readonly Child[]): View
  /** En colonnes de même largeur. */
  grid(columns: number, children: readonly Child[]): View
  /** L'un sous l'autre, avec une barre de défilement au-delà de `height` pixels. */
  scroll(height: number, children: readonly Child[]): View
  divider(): View
  button(label: string, onClick: () => void, options?: { isDisabled?: boolean; isMain?: boolean }): View
  /** Une icône du jeu, ou une image PNG de votre dépôt. `size` en pixels, de 16 à 256. */
  icon(name: string, options?: { size?: number; label?: string }): View
  /** Le dessin d'un adversaire, par son identifiant. */
  foe(id: string): View
  gauge(value: number, max: number, options?: { tone?: Tone; label?: string }): View
  input(options: { value: string; label: string; onChange: (value: string) => void }): View
  toggle(label: string, isOn: boolean, onChange: (isOn: boolean) => void): View
  select(options: {
    label: string
    value: string
    choices: readonly { value: string; label: string }[]
    onChange: (value: string) => void
  }): View
}
/** Un morceau d'interface, fait par `game.view`. */
export interface View {
  readonly type: string
}

/** Une couleur du thème, ou n'importe laquelle, comme « #ff8800 ». */
export type Color = 'gold' | 'cyan' | 'red' | 'green' | (string & {})

/** La minicarte et la carte du monde. Chaque appel remplace ce que le précédent y avait mis. */
export interface Maps {
  markers(markers: readonly Marker[]): void
  paths(paths: readonly { readonly points: readonly Spot[]; readonly color?: Color }[]): void
}
export interface Marker extends Spot {
  /** Au survol. */
  readonly label: string
  readonly color?: Color
  /** Une icône du jeu ou de votre dépôt, à la place du point. */
  readonly icon?: string
  /** Reste au bord de la minicarte quand il est trop loin, du côté où aller. */
  readonly isGuide?: boolean
}

/** Des tracés posés sur le sol. Chaque appel remplace ce que le précédent y avait mis. */
export interface Ground {
  /** Dans le monde, en cases. */
  draw(shapes: readonly Shape[]): void
  /** Sur le damier d'un combat. */
  light(lights: readonly { readonly cells: readonly Cell[]; readonly color: Color }[]): void
}
export type Shape =
  | { readonly type: 'line'; readonly points: readonly Spot[]; readonly color?: Color; readonly width?: number }
  | {
    readonly type: 'circle'
    readonly x: number
    readonly z: number
    readonly radius: number
    readonly color?: Color
    readonly isFilled?: boolean
  }

// ------------------------------------------------------------------ Ce qu'on fait

/**
 * Agir à la place du joueur. Un clic sur un bouton ou une entrée de menu du plugin permet une action, dans la seconde
 * qui suit. Sans clic, la promesse échoue. Si c'est le jeu qui refuse, il dit pourquoi à l'écran.
 */
export interface Actions {
  say(text: string, options?: { channel?: 'near' | 'world' | 'party' | 'guild' } | { to: string }): Promise<void>
  /** Mange, ou boit. */
  consume(item: string): Promise<void>
  /** Porte un exemplaire du sac. */
  equip(copy: string): Promise<void>
  wearPreset(name: string): Promise<void>
  /** Attaque un groupe à portée. */
  attack(group: string): Promise<void>
  inviteToParty(name: string): Promise<void>
  inspect(name: string): Promise<void>
  /** Revient à sa borne par le galet. */
  goHome(): Promise<void>
  /** Monte en selle, ou en descend. */
  ride(): Promise<void>
}

/** Ce que garde votre plugin, au serveur, pour ce personnage : 64 Ko en tout. Désinstaller le plugin l'efface. */
export interface Storage {
  /** `undefined` si rien n'a été gardé sous ce nom. */
  get<Value>(key: string): Value | undefined
  /** Tout ce que JSON sait écrire. `undefined` efface. */
  set(key: string, value: unknown): void
}

declare global {
  const game: Game

  // Le reste de ce qu'un plugin trouve en plus du langage : ni page web, ni Node.
  interface Console {
    log(...values: unknown[]): void
    info(...values: unknown[]): void
    debug(...values: unknown[]): void
    warn(...values: unknown[]): void
    error(...values: unknown[]): void
  }
  var console: Console
  function setTimeout(listener: () => void, delay?: number): number
  function clearTimeout(timer?: number): void
  function setInterval(listener: () => void, delay?: number): number
  function clearInterval(timer?: number): void
  function queueMicrotask(listener: () => void): void
  function structuredClone<Value>(value: Value): Value
}
