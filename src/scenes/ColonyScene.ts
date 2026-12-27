import Phaser from 'phaser';
import { RESOURCE_IDS, RESOURCES } from '../data/resources';
import { entretienJournalier, finirJournee, productionJournaliere } from '../game/economy';
import { abandonner, estJourDeVague, estJourMajeur, joursAvant, murPvMax, type GameState } from '../game/state';
import { sortieFaiteAujourdhui } from '../game/sorties';
import { annonceHorde } from '../game/vague';
import { button, COLORS, FONT, getState, setState } from './ui';

const ONGLETS = [
  { key: 'City', label: 'Bâtiments' },
  { key: 'Defense', label: 'Défenses' },
  { key: 'Tavern', label: 'Taverne' },
  { key: 'Army', label: 'Armée' },
  { key: 'Forge', label: 'Forge' },
] as const;

/** Haut de la zone libre pour le contenu de chaque onglet. */
export const CONTENT_TOP = 200;

/**
 * Base des écrans de la colonie : en-tête (jour, mur, ressources),
 * onglets et actions de la journée. Chaque onglet dessine son contenu.
 */
export abstract class ColonyScene extends Phaser.Scene {
  protected abstract drawContent(s: GameState): void;
  /** Faux pour les écrans hors onglets (ex. : choix de la sortie), qui ont leurs propres boutons. */
  protected piedDePage = true;

  get state(): GameState {
    return getState(this);
  }

  /** Remplace l'état et redessine l'écran. */
  protected commit(s: GameState): void {
    setState(this, s);
    this.scene.restart();
  }

  create(): void {
    const s = this.state;
    if (s.perdu) {
      this.scene.start('GameOver');
      return;
    }
    // Une vague en cours (ex. : page rechargée) doit être jouée.
    if (s.phase === 'vague') {
      this.scene.start('Battle');
      return;
    }
    // Un événement attend une réponse avant toute autre action.
    if (s.evenement && this.scene.key !== 'Evenement') {
      this.scene.start('Evenement', {});
      return;
    }
    this.drawHeader(s);
    this.drawContent(s);
    if (this.piedDePage) this.drawFooter(s);
  }

  /**
   * Pages d'une liste trop longue pour l'écran : « ◀ 1/3 ▶ », aligné à droite en (x, y).
   * Renvoie la page affichée, ramenée dans les limites (une liste peut avoir rétréci).
   */
  protected pagination(x: number, y: number, page: number, total: number, parPage: number, changer: (p: number) => void): number {
    const pages = Math.max(1, Math.ceil(total / parPage));
    const p = Math.min(Math.max(0, page), pages - 1);
    if (pages === 1) return p;
    const suiv = button(this, x - 18, y + 12, '▶', () => changer(p + 1), 15);
    const info = this.text(suiv.x - suiv.width / 2 - 10, y + 2, `${p + 1}/${pages}`, 16, COLORS.texteDoux).setOrigin(1, 0);
    const prec = button(this, info.x - info.width - 28, y + 12, '◀', () => changer(p - 1), 15);
    if (p === 0) prec.setAlpha(0.3).disableInteractive();
    if (p === pages - 1) suiv.setAlpha(0.3).disableInteractive();
    return p;
  }

  protected text(x: number, y: number, t: string, size = 18, color: string = COLORS.texte) {
    return this.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, color });
  }

  private drawHeader(s: GameState): void {
    const { width } = this.scale;
    this.text(40, 24, 'Colonie du Whorag', 32);
    // La horde du jour a déjà été repoussée : on annonce la suivante.
    const vague = joursAvant(s.jour + 1, estJourDeVague) + 1;
    const majeure = joursAvant(s.jour + 1, estJourMajeur) + 1;
    const alerte = `Horde dans ${vague} j  ·  Horde majeure dans ${majeure} j`;
    this.text(width - 40, 32, `Jour ${s.jour}   ·   Mur ${s.murPv}/${murPvMax(s)}   ·   ${alerte}`, 18, COLORS.texteDoux)
      .setOrigin(1, 0);

    // Ressources avec le solde du jour (production − entretien)
    const prod = productionJournaliere(s);
    const entretien = entretienJournalier(s) as Partial<Record<string, number>>;
    RESOURCE_IDS.forEach((id, i) => {
      const x = 40 + i * 200;
      const net = prod[id] - (entretien[id] ?? 0);
      this.text(x, 76, `${RESOURCES[id].name} ${s.ressources[id]}`, 21);
      this.text(x, 104, `${net >= 0 ? '+' : ''}${net} / jour`, 14, net < 0 ? COLORS.danger : COLORS.texteDoux);
    });

    // Onglets
    ONGLETS.forEach((o, i) => {
      const actif = this.scene.key === o.key;
      const t = this.text(40 + i * 160, 140, o.label, 22, actif ? COLORS.sableTexte : COLORS.texteDoux)
        .setInteractive({ useHandCursor: true });
      if (actif) this.add.rectangle(t.x + t.width / 2, 172, t.width, 3, COLORS.sable);
      else t.on('pointerup', () => this.scene.start(o.key));
    });
    this.add.rectangle(width / 2, 180, width - 80, 1, COLORS.sable, 0.4);
  }

  private drawFooter(s: GameState): void {
    const { width, height } = this.scale;
    const annonce = annonceHorde(s);
    if (annonce && !s.journal.length) this.text(40, height - 92, annonce, 15, COLORS.sableTexte);
    if (s.journal.length) this.text(40, height - 92, s.journal.join('  '), 16, COLORS.danger);

    const faite = sortieFaiteAujourdhui(s);
    const sortie = button(this, width / 2 - 170, height - 40, faite ? 'Sortie faite aujourd\'hui' : 'Lancer une sortie',
      () => this.scene.start('Sortie'));
    if (faite) sortie.setAlpha(0.4).disableInteractive();
    button(this, width / 2 + 170, height - 40, 'Finir la journée', () => {
      const next = finirJournee(this.state);
      setState(this, next);
      if (next.phase === 'vague') this.scene.start('Battle');
      else this.scene.restart();
    });

    const quitter = button(this, width - 80, height - 40, 'Abandonner', () => this.confirmerAbandon(), 14);
    quitter.setColor(COLORS.texteDoux).setBackgroundColor('#2a221a');
  }

  /** Demande confirmation avant d'abandonner : la partie ne pourra pas être reprise. */
  private confirmerAbandon(): void {
    const { width, height } = this.scale;
    const DESSUS = 5000;
    const elements: Phaser.GameObjects.GameObject[] = [];
    // Le voile bloque les clics sur l'écran derrière.
    elements.push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6).setDepth(DESSUS).setInteractive());
    elements.push(this.add.rectangle(width / 2, height / 2, 620, 260, 0x1e1912).setStrokeStyle(2, COLORS.sable).setDepth(DESSUS));
    elements.push(this.text(width / 2, height / 2 - 80, 'Abandonner la colonie ?', 28, COLORS.danger).setOrigin(0.5).setDepth(DESSUS));
    elements.push(this.text(width / 2, height / 2 - 30, 'La partie sera perdue et ne pourra pas être reprise.', 17, COLORS.texteDoux)
      .setOrigin(0.5).setDepth(DESSUS));
    elements.push(button(this, width / 2 - 130, height / 2 + 60, 'Continuer à jouer', () => elements.forEach((e) => e.destroy()), 18)
      .setDepth(DESSUS));
    elements.push(button(this, width / 2 + 140, height / 2 + 60, 'Abandonner', () => {
      setState(this, abandonner(this.state));
      this.scene.start('GameOver');
    }, 18).setColor(COLORS.danger).setDepth(DESSUS));
  }
}
