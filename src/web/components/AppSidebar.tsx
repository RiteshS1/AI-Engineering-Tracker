import {
	Bot,
	BrainCircuit,
	Check,
	ChevronRight,
	CirclePlay,
	FileText,
	FlaskConical,
	LayoutDashboard,
	LogIn,
	LogOut,
	MessagesSquare,
	Plug,
	Rocket,
	Search,
	Terminal,
	Workflow,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible.tsx";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuAction,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	SidebarRail,
	useSidebar,
} from "@/components/ui/sidebar.tsx";
import type { Stage } from "../../shared/roadmap.ts";
import { phases, stageItems, stages } from "../../shared/roadmap.ts";
import { allItems, useTracker } from "../tracker.ts";

const ICONS: Record<string, LucideIcon> = {
	python: Terminal,
	llm: BrainCircuit,
	search: Search,
	rag: FileText,
	agents: Bot,
	langgraph: Workflow,
	mcp: Plug,
	evals: FlaskConical,
	production: Rocket,
	interviews: MessagesSquare,
};

const ROW = "h-9 font-semibold group-data-[collapsible=icon]:p-1!";

/** The coloured square that stays visible when the sidebar is collapsed. */
function Chip({ children }: { children: ReactNode }) {
	return (
		<span className="grid size-6 shrink-0 place-items-center rounded-md bg-(--tone) text-[#1b2c34]">
			{children}
		</span>
	);
}

function PageLink({ to, done, children }: { to: string; done?: boolean; children: ReactNode }) {
	const [path] = useLocation();
	const active = path === to;
	return (
		<SidebarMenuSubItem>
			<SidebarMenuSubButton
				isActive={active}
				className="h-8 text-(--soft) data-active:bg-(--tint) data-active:font-semibold"
				render={<Link href={to} aria-current={active ? "page" : undefined} />}
			>
				<span className="truncate">{children}</span>
				{done && <Check className="ml-auto" role="img" aria-label="done" />}
			</SidebarMenuSubButton>
		</SidebarMenuSubItem>
	);
}

function ModuleItem({ stage, open }: { stage: Stage; open: boolean }) {
	const { completed, viewingOwn } = useTracker();
	const [path] = useLocation();
	// Opening a module's page expands it. The arrow lets you look inside without leaving.
	const [expanded, setExpanded] = useState(open);
	const [wasOpen, setWasOpen] = useState(open);
	if (open !== wasOpen) {
		setWasOpen(open);
		setExpanded(open);
	}
	const items = stageItems(stage);
	const done = items.filter((item) => completed.has(item.id)).length;
	const base = `/learn/${stage.id}`;
	const Icon = ICONS[stage.id] ?? Terminal;
	return (
		<Collapsible
			open={expanded}
			onOpenChange={setExpanded}
			render={<SidebarMenuItem className={`tone-${stages.indexOf(stage) % 5}`} />}
		>
			<SidebarMenuButton
				tooltip={stage.title}
				isActive={path === base}
				className={`${ROW} ${open ? "group-data-[collapsible=icon]:bg-(--tint)" : ""}`}
				render={<Link href={base} aria-current={path === base ? "page" : undefined} />}
			>
				<Chip>
					<Icon aria-hidden="true" />
				</Chip>
				<span>{stage.shortTitle}</span>
			</SidebarMenuButton>
			{done > 0 && (
				<SidebarMenuBadge className="top-2! right-8 text-(--soft)">
					{done === items.length ? (
						<Check className="size-4" role="img" aria-label="Module finished" />
					) : (
						<>
							{done}/{items.length}
							<span className="sr-only"> done</span>
						</>
					)}
				</SidebarMenuBadge>
			)}
			<CollapsibleTrigger
				render={
					<SidebarMenuAction
						aria-label={`Show pages in ${stage.shortTitle}`}
						className="top-2! data-panel-open:[&>svg]:rotate-90 [&>svg]:transition-transform"
					/>
				}
			>
				<ChevronRight aria-hidden="true" />
			</CollapsibleTrigger>
			<CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 data-ending-style:h-0 data-starting-style:h-0">
				<SidebarMenuSub className="mr-0 my-1 pr-0">
					{stage.topics.map((topic) => (
						<PageLink key={topic.id} to={`/learn/${topic.id}`} done={completed.has(topic.id)}>
							{topic.title}
						</PageLink>
					))}
					<PageLink to={`${base}/project`} done={completed.has(stage.project.id)}>
						Build the project
					</PageLink>
					<PageLink to={`${base}/questions`} done={completed.has(`${stage.id}/explained`)}>
						Interview questions
					</PageLink>
					<PageLink to={`${base}/resources`}>Videos and reading</PageLink>
					{viewingOwn && <PageLink to={`${base}/notes`}>My notes</PageLink>}
				</SidebarMenuSub>
			</CollapsibleContent>
		</Collapsible>
	);
}

function Header() {
	const { completed } = useTracker();
	const share = completed.size / allItems.length;
	return (
		<SidebarHeader>
			<SidebarMenu>
				<SidebarMenuItem>
					<SidebarMenuButton size="lg" tooltip="Home" render={<Link href="/" />}>
						<img src="/favicon.svg" alt="" className="size-8 shrink-0" />
						<span className="grid leading-tight">
							<span className="font-(family-name:--display) text-[1.05rem] font-semibold">
								AI Engineering
							</span>
							<span className="text-xs text-(--soft)">
								{completed.size} of {allItems.length} steps
							</span>
						</span>
						<svg className="step-ring ml-auto size-9!" viewBox="0 0 36 36" aria-hidden="true">
							<circle cx="18" cy="18" r="15" />
							<circle cx="18" cy="18" r="15" pathLength="1" strokeDasharray={`${share} 1`} />
							<text x="18" y="18.5">
								{Math.round(share * 100)}%
							</text>
						</svg>
					</SidebarMenuButton>
				</SidebarMenuItem>
			</SidebarMenu>
		</SidebarHeader>
	);
}

function Profile() {
	const { account, signOut } = useTracker();
	return (
		<SidebarFooter className="tone-4 border-t border-sidebar-border">
			<SidebarMenu>
				<SidebarMenuItem>
					{account ? (
						<div className="flex items-center gap-2 p-1 text-sm font-semibold group-data-[collapsible=icon]:flex-col">
							<Chip>{account.login.charAt(0).toUpperCase()}</Chip>
							<span className="truncate group-data-[collapsible=icon]:hidden">{account.login}</span>
							<button
								type="button"
								aria-label="Sign out"
								title="Sign out"
								className="ml-auto grid size-8 place-items-center rounded-md hover:bg-sidebar-accent group-data-[collapsible=icon]:ml-0"
								onClick={signOut}
							>
								<LogOut className="size-4" aria-hidden="true" />
							</button>
						</div>
					) : (
						<SidebarMenuButton
							tooltip="Sign in with GitHub"
							className={ROW}
							render={<a href="/auth/login" />}
						>
							<Chip>
								<LogIn aria-hidden="true" />
							</Chip>
							<span>Sign in with GitHub</span>
						</SidebarMenuButton>
					)}
				</SidebarMenuItem>
			</SidebarMenu>
		</SidebarFooter>
	);
}

const TOP_PAGES = [
	{ to: "/learn", title: "Overview", Icon: LayoutDashboard },
	{ to: "/learn/library", title: "Videos and reading", Icon: CirclePlay },
];

export function AppSidebar({ stage }: { stage: Stage | undefined }) {
	const [path] = useLocation();
	const { setOpenMobile } = useSidebar();
	useEffect(() => setOpenMobile(false), [path, setOpenMobile]);
	return (
		<Sidebar collapsible="icon" className="border-sidebar-border">
			<Header />
			<SidebarContent>
				<nav aria-label="Course">
					<SidebarGroup>
						<SidebarMenu>
							{TOP_PAGES.map(({ to, title, Icon }) => (
								<SidebarMenuItem key={to}>
									<SidebarMenuButton
										tooltip={title}
										isActive={path === to}
										className="h-9 font-semibold"
										render={<Link href={to} aria-current={path === to ? "page" : undefined} />}
									>
										<Icon aria-hidden="true" />
										<span>{title}</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							))}
						</SidebarMenu>
					</SidebarGroup>
					{phases.map((phase) => (
						<SidebarGroup key={phase.id} className="py-1">
							<SidebarGroupLabel>{phase.title}</SidebarGroupLabel>
							<SidebarMenu className="gap-0.5">
								{stages
									.filter((candidate) => phase.stageIds.includes(candidate.id))
									.map((candidate) => (
										<ModuleItem key={candidate.id} stage={candidate} open={candidate === stage} />
									))}
							</SidebarMenu>
						</SidebarGroup>
					))}
				</nav>
			</SidebarContent>
			<Profile />
			<SidebarRail />
		</Sidebar>
	);
}
