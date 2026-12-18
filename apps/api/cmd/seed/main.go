package main

import (
	"context"
	"encoding/json"
	"log"
	"os"

	"github.com/Raman-Khiva/openhub/internal/database"
	"github.com/jackc/pgx/v5/pgtype"
)

type TargetRepo struct {
	Org   string `json:"org"`
	Name  string `json:"repo"`
	Owner string `json:"owner"`
}

func targetRepos() []TargetRepo {
	var repos []TargetRepo
	err := json.Unmarshal([]byte(

		`[
{ "org": "Mifos Initiative", "owner": "openMF", "repo": "web-app" },
{ "org": "Public Lab", "owner": "publiclab", "repo": "plots2" },
{ "org": "Joplin", "owner": "laurent22", "repo": "joplin" }
]`), &repos)
	// 	var repos []TargetRepo
	// 	err := json.Unmarshal([]byte(`[
	//   { "org": "Kubeflow", "owner": "kubeflow", "repo": "trainer" },
	//  { "org": "Rocket.Chat", "owner": "RocketChat", "repo": "Rocket.Chat" },
	// { "org": "Open HealthCare Network", "owner": "ohcnetwork", "repo": "care_fe" },
	// { "org": "AsyncAPI", "owner": "asyncapi", "repo": "studio" },
	// { "org": "AsyncAPI", "owner": "asyncapi", "repo": "website" },
	// { "org": "AOSSIE", "owner": "AOSSIE-Org", "repo": "SocialGenie" },
	// { "org": "OWASP", "owner": "juice-shop", "repo": "juice-shop" },
	// { "org": "Open HealthCare Network", "owner": "ohcnetwork", "repo": "ayushma_fe" },
	// { "org": "Jitsi", "owner": "jitsi", "repo": "jitsi-meet" },
	// { "org": "AsyncAPI", "owner": "asyncapi", "repo": "parser-js" },
	// { "org": "AsyncAPI", "owner": "asyncapi", "repo": "generator" },
	// { "org": "Oppia", "owner": "oppia", "repo": "oppia" },
	// { "org": "stdlib", "owner": "stdlib-js", "repo": "stdlib" },
	// { "org": "Casbin", "owner": "casbin", "repo": "casdoor" },
	// { "org": "Processing Foundation", "owner": "processing", "repo": "p5.js" },
	// { "org": "OpenWISP", "owner": "openwisp", "repo": "openwisp-wifi-login-pages" }
	//   { "org": "Kubeflow", "owner": "kubeflow", "repo": "pipelines" },
	//   { "org": "Kubeflow", "owner": "kubeflow", "repo": "katib" },
	//   { "org": "Kubeflow", "owner": "kubeflow", "repo": "model-registry" },
	//   { "org": "Meshery", "owner": "meshery", "repo": "meshery" },
	//   { "org": "Meshery", "owner": "meshery", "repo": "meshkit" },
	//   { "org": "Konflux", "owner": "konflux-ci", "repo": "konflux-ci" },
	//   { "org": "Konflux", "owner": "konflux-ci", "repo": "build-service" },
	//   { "org": "Unikraft", "owner": "unikraft", "repo": "unikraft" },
	//   { "org": "Unikraft", "owner": "unikraft", "repo": "kraftkit" },
	//   { "org": "CRIU", "owner": "checkpoint-restore", "repo": "criu" },
	//   { "org": "Boa", "owner": "boa-dev", "repo": "boa" },
	//   { "org": "Graphite", "owner": "GraphiteEditor", "repo": "Graphite" },
	//   { "org": "dora-rs", "owner": "dora-rs", "repo": "dora" },
	//   { "org": "Rust Project", "owner": "rust-lang", "repo": "rust" },
	//   { "org": "Webpack", "owner": "webpack", "repo": "webpack" },
	//   { "org": "Neutralinojs", "owner": "neutralinojs", "repo": "neutralinojs" },
	//   { "org": "Neovim", "owner": "neovim", "repo": "neovim" },
	//   { "org": "Zulip", "owner": "zulip", "repo": "zulip" },
	//   { "org": "Wagtail", "owner": "wagtail", "repo": "wagtail" },
	//   { "org": "Project Mesa", "owner": "projectmesa", "repo": "mesa" },
	//   { "org": "DeepChem", "owner": "deepchem", "repo": "deepchem" },
	//   { "org": "JabRef e.V.", "owner": "JabRef", "repo": "jabref" },
	//   { "org": "Checkstyle", "owner": "checkstyle", "repo": "checkstyle" },
	//   { "org": "CircuitVerse.org", "owner": "CircuitVerse", "repo": "CircuitVerse" },
	//   { "org": "Metasploit", "owner": "rapid7", "repo": "metasploit-framework" },
	//   { "org": "The OpenROAD Initiative", "owner": "The-OpenROAD-Project", "repo": "OpenROAD" },
	//   { "org": "cBioPortal for Cancer Genomics", "owner": "cBioPortal", "repo": "cbioportal" },
	//   { "org": "MIT App Inventor", "owner": "mit-cml", "repo": "appinventor-sources" },
	//   { "org": "Sugar Labs", "owner": "sugarlabs", "repo": "musicblocks" }
	// ]`), &repos)
	//
	if err != nil {
		println("Error while unmarshalling repos")
		return nil
	}

	return repos
}

func main() {
	ctx := context.Background()
	pool, err := database.ConnectDB(ctx, os.Getenv("OPENHUB_DATABASE_URL"))
	if err != nil {
		log.Fatal(err)
	}

	queries := database.New(pool)

	targetRepos := targetRepos()

	println("Starting database seeding!")
	for _, repo := range targetRepos {
		err := queries.CreateRepo(ctx, database.CreateRepoParams{Name: repo.Name, Owner: repo.Owner, Organisation: pgtype.Text{
			String: repo.Org, Valid: true,
		}})
		if err != nil {
			println("Faield to seed database")
			log.Fatal(err)
		}
	}

	println("Database seeded successfully!")
	println("Now returning.")
}
